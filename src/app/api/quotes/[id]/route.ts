import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, getQuoteComparisonById, logAudit } from "@/lib/db";
import { QuoteOption } from "@/lib/types";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const comp = getQuoteComparisonById(id);
  if (!comp) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ comparison: comp });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const existing = getQuoteComparisonById(id);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = (await req.json()) as {
    recommendedQuoteId?: string;
    agentNote?: string;
    quotes?: QuoteOption[];
  };

  const db = getDb();
  const nextRec = body.recommendedQuoteId ?? existing.recommendedQuoteId;
  const nextNote = body.agentNote ?? existing.agentNote;
  const nextQuotes = body.quotes ?? existing.quotes;

  db.prepare(
    `UPDATE quote_comparisons SET recommended_quote_id = ?, agent_note = ?, quotes_json = ? WHERE id = ?`
  ).run(nextRec, nextNote, JSON.stringify(nextQuotes), id);

  const settings = getAgencySettings();
  logAudit("quote_comparison", id, "CLIENT_PACK_UPDATED", settings.agentName, `Updated recommendation/notes for "${existing.title}".`);

  return NextResponse.json({ ok: true });
}
