import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, logAudit } from "@/lib/db";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const body = (await req.json()) as {
    status?: "open" | "carrier_emailed" | "resolved";
    reviewerNotes?: string;
    signOff?: boolean;
  };

  const db = getDb();
  const existing = db.prepare(`SELECT id, title, status, reviewer_notes FROM policy_checks WHERE id = ?`).get(id) as
    | { id: string; title: string; status: string; reviewer_notes: string }
    | undefined;
  if (!existing) {
    return NextResponse.json({ error: "Policy check not found" }, { status: 404 });
  }

  const settings = getAgencySettings();
  const nextStatus = body.status ?? existing.status;
  const nextNotes = body.reviewerNotes ?? existing.reviewer_notes;
  const signedOffBy = body.signOff || nextStatus === "resolved" ? settings.agentName : null;
  const signedOffAt = body.signOff || nextStatus === "resolved" ? new Date().toISOString() : null;

  db.prepare(
    `UPDATE policy_checks
     SET status = ?, reviewer_notes = ?, signed_off_by = COALESCE(?, signed_off_by), signed_off_at = COALESCE(?, signed_off_at)
     WHERE id = ?`
  ).run(nextStatus, nextNotes, signedOffBy, signedOffAt, id);

  logAudit(
    "policy_check",
    id,
    nextStatus === "resolved" ? "EO_SIGNED_OFF" : "STATUS_UPDATED",
    settings.agentName,
    `Updated "${existing.title}" to ${nextStatus}${nextNotes ? ` — ${nextNotes}` : ""}`
  );

  return NextResponse.json({ ok: true, id, status: nextStatus, signedOffBy, signedOffAt });
}

export async function DELETE(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const db = getDb();
  db.prepare(`DELETE FROM policy_checks WHERE id = ?`).run(id);
  return NextResponse.json({ ok: true });
}
