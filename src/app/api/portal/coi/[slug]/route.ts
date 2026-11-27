import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getClientBySlug, getDb, logAudit } from "@/lib/db";
import { evaluateCoiRequest } from "@/lib/coi-compliance";
import { CoiRequestedWordings, CoiRequiredLimits } from "@/lib/types";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const client = getClientBySlug(slug);
  if (!client) {
    return NextResponse.json({ error: "Client portal not found" }, { status: 404 });
  }
  const settings = getAgencySettings();
  return NextResponse.json({
    agencyName: settings.agencyName,
    agentName: settings.agentName,
    agencyPhone: settings.phone,
    client: {
      id: client.id,
      slug: client.slug,
      name: client.name,
      activePolicies: client.policies.map((p) => ({
        lineOfBusiness: p.lineOfBusiness,
        carrier: p.carrier,
        expiryDate: p.expiryDate,
        endorsements: p.endorsements.filter((e) => e.included).map((e) => e.name),
      })),
    },
  });
}

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const client = getClientBySlug(slug);
  if (!client) {
    return NextResponse.json({ error: "Client portal not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    holderName: string;
    holderAddress: string;
    holderEmail?: string;
    projectDescription: string;
    requiredLimits?: CoiRequiredLimits;
    requestedWordings?: CoiRequestedWordings;
  };

  if (!body.holderName || !body.holderAddress || !body.projectDescription) {
    return NextResponse.json(
      { error: "Certificate holder name, address, and project description are required." },
      { status: 400 }
    );
  }

  const requiredLimits: CoiRequiredLimits = body.requiredLimits || {};
  const requestedWordings: CoiRequestedWordings = body.requestedWordings || {
    additionalInsured: false,
    primaryAndNonContributory: false,
    waiverOfSubrogation: false,
    noticeOfCancellation30Days: false,
  };

  const settings = getAgencySettings();
  const compliance = evaluateCoiRequest(
    {
      clientName: client.name,
      holderName: body.holderName,
      projectDescription: body.projectDescription,
      requiredLimits,
      requestedWordings,
    },
    client.policies,
    settings.agencyName
  );

  const id = `coi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date().toISOString();
  const db = getDb();

  db.prepare(
    `INSERT INTO coi_requests (id, client_id, holder_name, holder_address, holder_email, project_description, required_limits_json, requested_wordings_json, compliance_result_json, compliance_status, workflow_status, certificate_number, issued_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?)`
  ).run(
    id,
    client.id,
    body.holderName,
    body.holderAddress,
    body.holderEmail || "",
    body.projectDescription,
    JSON.stringify(requiredLimits),
    JSON.stringify(requestedWordings),
    JSON.stringify(compliance),
    compliance.overallStatus,
    now
  );

  logAudit(
    "coi_request",
    id,
    "SELF_SERVE_COI_SUBMITTED",
    `${client.name} (Self-Serve Portal)`,
    `Submitted COI request for ${body.holderName}; Gate status: ${compliance.overallStatus.toUpperCase()}.`
  );

  return NextResponse.json({
    id,
    complianceStatus: compliance.overallStatus,
    checks: compliance.checks,
    message:
      compliance.overallStatus === "pass"
        ? "All policy limits and endorsements verified! Your request is queued for 1-click release by your agent."
        : "Your request was received and flagged for agent review because one or more requested limits/endorsements require a policy endorsement.",
  });
}
