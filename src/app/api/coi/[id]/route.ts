import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getCoiRequestById, getDb, logAudit } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const existing = getCoiRequestById(id);
  if (!existing) {
    return NextResponse.json({ error: "COI request not found" }, { status: 404 });
  }

  const body = (await req.json()) as {
    workflowStatus: "pending" | "approved" | "issued" | "rejected";
    overrideReason?: string;
  };

  if (body.workflowStatus === "issued" && existing.complianceStatus === "blocked" && !body.overrideReason) {
    return NextResponse.json(
      { error: "Cannot issue a BLOCKED COI without carrier endorsement or explicit E&O override reason." },
      { status: 400 }
    );
  }

  const settings = getAgencySettings();
  const certNumber =
    body.workflowStatus === "issued"
      ? existing.certificateNumber || `CERT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`
      : existing.certificateNumber;
  const issuedAt = body.workflowStatus === "issued" ? new Date().toISOString() : existing.issuedAt;

  const db = getDb();
  db.prepare(
    `UPDATE coi_requests SET workflow_status = ?, certificate_number = ?, issued_at = ? WHERE id = ?`
  ).run(body.workflowStatus, certNumber, issuedAt, id);

  logAudit(
    "coi_request",
    id,
    body.workflowStatus === "issued" ? "ACORD_25_ISSUED" : `COI_${body.workflowStatus.toUpperCase()}`,
    settings.agentName,
    `COI for ${existing.holderName} (${existing.clientName}) -> ${body.workflowStatus}${certNumber ? ` (${certNumber})` : ""}${
      body.overrideReason ? ` | Override: ${body.overrideReason}` : ""
    }`
  );

  return NextResponse.json({ ok: true, workflowStatus: body.workflowStatus, certificateNumber: certNumber, issuedAt });
}
