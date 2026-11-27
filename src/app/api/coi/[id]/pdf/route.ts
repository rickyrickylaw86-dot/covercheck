import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getCoiRequestById, listClients } from "@/lib/db";
import { generateAcord25StyleCoiPdf } from "@/lib/pdf-generator";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const coi = getCoiRequestById(id);
  if (!coi) {
    return NextResponse.json({ error: "COI request not found" }, { status: 404 });
  }

  const client = listClients("all").find((c) => c.id === coi.clientId);
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  const settings = getAgencySettings();
  const pdfBytes = await generateAcord25StyleCoiPdf(
    coi,
    client.name,
    client.address,
    client.policies,
    settings
  );

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="ACORD-25-${coi.certificateNumber || coi.id}.pdf"`,
    },
  });
}
