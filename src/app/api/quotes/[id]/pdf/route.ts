import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getQuoteComparisonById } from "@/lib/db";
import { generateClientComparisonPdf } from "@/lib/pdf-generator";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const comparison = getQuoteComparisonById(id);
  if (!comparison) {
    return NextResponse.json({ error: "Quote comparison not found" }, { status: 404 });
  }

  const settings = getAgencySettings();
  const pdfBytes = await generateClientComparisonPdf(comparison, settings);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="CoverCheck-Renewal-Pack-${id}.pdf"`,
    },
  });
}
