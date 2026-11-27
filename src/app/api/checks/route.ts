import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, listPolicyChecks, logAudit } from "@/lib/db";
import { comparePolicies } from "@/lib/eo-diff-engine";
import { parsePolicyWithOptionalLLM } from "@/lib/policy-parser";
import { NormalizedPolicy, PracticeFilter, PracticeType } from "@/lib/types";

export async function GET(req: NextRequest) {
  const practice = (req.nextUrl.searchParams.get("practice") || "all") as PracticeFilter;
  const checks = listPolicyChecks(practice);
  return NextResponse.json({ checks });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      clientId?: string | null;
      practice?: PracticeType;
      expiringText?: string;
      renewalText?: string;
      expiring?: NormalizedPolicy;
      renewal?: NormalizedPolicy;
    };

    const settings = getAgencySettings();
    const llmConfig = {
      provider: settings.llmProvider,
      apiKey: settings.llmApiKey,
      model: settings.llmModel,
    };

    let expiring = body.expiring;
    let renewal = body.renewal;
    let parseMode: "deterministic" | "llm" = "deterministic";

    if (!expiring && body.expiringText) {
      const res = await parsePolicyWithOptionalLLM(body.expiringText, body.practice, llmConfig);
      expiring = res.policy;
      parseMode = res.mode;
    }
    if (!renewal && body.renewalText) {
      const res = await parsePolicyWithOptionalLLM(body.renewalText, body.practice, llmConfig);
      renewal = res.policy;
      if (res.mode === "llm") parseMode = "llm";
    }

    if (!expiring || !renewal) {
      return NextResponse.json(
        { error: "Both expiring and renewal policy text (or structured JSON) are required." },
        { status: 400 }
      );
    }

    const diff = comparePolicies(expiring, renewal, settings.agencyName);
    const id = `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const practice = body.practice || renewal.practice || expiring.practice || "pc";
    const title = body.title?.trim() || `${expiring.insuredName} — ${renewal.lineOfBusiness} Renewal Check`;
    const now = new Date().toISOString();

    const db = getDb();
    db.prepare(
      `INSERT INTO policy_checks (id, client_id, practice, title, expiring_json, renewal_json, findings_json, risk_score, critical_count, warning_count, status, reviewer_notes, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?)`
    ).run(
      id,
      body.clientId ?? null,
      practice,
      title,
      JSON.stringify(expiring),
      JSON.stringify(renewal),
      JSON.stringify(diff.findings),
      diff.riskScore,
      diff.criticalCount,
      diff.warningCount,
      now
    );

    logAudit(
      "policy_check",
      id,
      "EO_SCAN_COMPLETED",
      settings.agentName,
      `Ran ${parseMode} policy check "${title}": ${diff.criticalCount} critical, ${diff.warningCount} warning findings (Risk ${diff.riskScore}/100).`
    );

    return NextResponse.json({
      id,
      parseMode,
      diff,
      check: {
        id,
        clientId: body.clientId ?? null,
        practice,
        title,
        expiring,
        renewal,
        findings: diff.findings,
        riskScore: diff.riskScore,
        criticalCount: diff.criticalCount,
        warningCount: diff.warningCount,
        status: "open",
        reviewerNotes: "",
        signedOffBy: null,
        signedOffAt: null,
        createdAt: now,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to run policy check" },
      { status: 500 }
    );
  }
}
