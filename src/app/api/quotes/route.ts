import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, listQuoteComparisons, logAudit } from "@/lib/db";
import { CurrencyCode, NormalizedPolicy, PracticeFilter, PracticeType, QuoteOption } from "@/lib/types";

export async function GET(req: NextRequest) {
  const practice = (req.nextUrl.searchParams.get("practice") || "all") as PracticeFilter;
  const comparisons = listQuoteComparisons(practice);
  return NextResponse.json({ comparisons });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      clientId: string;
      practice: PracticeType;
      title: string;
      currency: CurrencyCode;
      expiring: NormalizedPolicy;
      quotes: QuoteOption[];
      recommendedQuoteId?: string;
      agentNote?: string;
    };

    if (!body.clientId || !body.expiring || !Array.isArray(body.quotes) || body.quotes.length === 0) {
      return NextResponse.json({ error: "clientId, expiring policy, and at least one quote are required." }, { status: 400 });
    }

    const id = `qc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const recId = body.recommendedQuoteId || body.quotes[0].id;
    const db = getDb();

    db.prepare(
      `INSERT INTO quote_comparisons (id, client_id, practice, title, currency, expiring_json, quotes_json, recommended_quote_id, agent_note, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      body.clientId,
      body.practice || "pc",
      body.title || `${body.expiring.insuredName} — Renewal Comparison`,
      body.currency || body.expiring.currency || "USD",
      JSON.stringify(body.expiring),
      JSON.stringify(body.quotes),
      recId,
      body.agentNote || "",
      now
    );

    const settings = getAgencySettings();
    logAudit(
      "quote_comparison",
      id,
      "CLIENT_PACK_CREATED",
      settings.agentName,
      `Created renewal comparison "${body.title}" with ${body.quotes.length} carrier options.`
    );

    return NextResponse.json({ id, createdAt: now });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save quote comparison" },
      { status: 500 }
    );
  }
}
