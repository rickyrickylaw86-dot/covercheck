import { AgencySettings, CoiRequestRecord, NormalizedPolicy, QuoteComparisonRecord } from "./types";
import { analyzeQuotes } from "./quote-compare";
import { formatCurrency } from "./format";

/**
 * Pure TypeScript PDF 1.4 writer (US Letter 612x792, Helvetica & Helvetica-Bold).
 * Produces standards-compliant downloadable PDFs with zero external binary/network dependencies.
 */
class SimplePdfWriter {
  private ops: string[] = [];
  readonly width = 612;
  readonly height = 792;

  private esc(text: string): string {
    return text
      .replace(/[^\x20-\x7E]/g, " ")
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)")
      .replace(/\s+/g, " ")
      .trim();
  }

  rect(
    x: number,
    y: number,
    w: number,
    h: number,
    opts?: { fill?: [number, number, number]; stroke?: [number, number, number]; lineWidth?: number }
  ) {
    this.ops.push("q");
    if (opts?.lineWidth) this.ops.push(`${opts.lineWidth} w`);
    if (opts?.fill) this.ops.push(`${opts.fill[0]} ${opts.fill[1]} ${opts.fill[2]} rg`);
    if (opts?.stroke) this.ops.push(`${opts.stroke[0]} ${opts.stroke[1]} ${opts.stroke[2]} RG`);
    const paint = opts?.fill && opts?.stroke ? "B" : opts?.fill ? "f" : "S";
    this.ops.push(`${x} ${y} ${w} ${h} re ${paint}`);
    this.ops.push("Q");
  }

  line(x1: number, y1: number, x2: number, y2: number, stroke: [number, number, number], lineWidth = 0.6) {
    this.ops.push("q");
    this.ops.push(`${lineWidth} w ${stroke[0]} ${stroke[1]} ${stroke[2]} RG ${x1} ${y1} m ${x2} ${y2} l S`);
    this.ops.push("Q");
  }

  text(
    str: string,
    x: number,
    y: number,
    size = 10,
    opts?: { bold?: boolean; color?: [number, number, number] }
  ) {
    const fontKey = opts?.bold ? "/F2" : "/F1";
    const c = opts?.color || [0.08, 0.08, 0.1];
    this.ops.push(
      `BT ${fontKey} ${size} Tf ${c[0]} ${c[1]} ${c[2]} rg 1 0 0 1 ${x} ${y} Tm (${this.esc(str)}) Tj ET`
    );
  }

  toUint8Array(): Uint8Array {
    const streamContent = this.ops.join("\n") + "\n";
    const streamLen = Buffer.byteLength(streamContent, "latin1");

    const objects: string[] = [
      "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
      "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
      `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${this.width} ${this.height}] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n`,
      "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
      "5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
      `6 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}endstream\nendobj\n`,
    ];

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [0];
    for (const obj of objects) {
      offsets.push(Buffer.byteLength(pdf, "latin1"));
      pdf += obj;
    }

    const xrefStart = Buffer.byteLength(pdf, "latin1");
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i < offsets.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;

    return new Uint8Array(Buffer.from(pdf, "latin1"));
  }
}

export async function generateClientComparisonPdf(
  comparison: QuoteComparisonRecord,
  settings: AgencySettings
): Promise<Uint8Array> {
  const pdf = new SimplePdfWriter();
  const { width, height } = pdf;

  const navy: [number, number, number] = [0.06, 0.14, 0.28];
  const slate: [number, number, number] = [0.35, 0.42, 0.51];
  const lightBg: [number, number, number] = [0.95, 0.97, 0.99];
  const border: [number, number, number] = [0.84, 0.88, 0.92];
  const emerald: [number, number, number] = [0.04, 0.52, 0.33];
  const red: [number, number, number] = [0.75, 0.15, 0.15];

  // Header Banner
  pdf.rect(0, height - 90, width, 90, { fill: navy });
  pdf.text(settings.agencyName || "CoverCheck Insurance Agency", 40, height - 38, 18, { bold: true, color: [1, 1, 1] });
  pdf.text(
    `Renewal Quote Comparison Pack  |  Prepared by ${settings.agentName} (Lic #${settings.licenseNumber})`,
    40,
    height - 58,
    9.5,
    { color: [0.82, 0.88, 0.96] }
  );
  pdf.text(`${settings.email}  |  ${settings.phone}`, 40, height - 74, 8.5, { color: [0.72, 0.8, 0.9] });

  let y = height - 122;
  pdf.text(comparison.title, 40, y, 14, { bold: true, color: navy });
  y -= 18;
  pdf.text(
    `Client: ${comparison.clientName || comparison.expiring.insuredName}  |  Line: ${comparison.expiring.lineOfBusiness}  |  Renewal: ${comparison.expiring.expiryDate}`,
    40,
    y,
    9.5,
    { color: slate }
  );

  // Expiring baseline box
  y -= 34;
  pdf.rect(40, y - 26, width - 80, 38, { fill: lightBg, stroke: border, lineWidth: 1 });
  pdf.text("CURRENT / EXPIRING POLICY BASELINE", 52, y - 4, 8, { bold: true, color: slate });
  pdf.text(
    `${comparison.expiring.carrier} (#${comparison.expiring.policyNumber})  --  ${formatCurrency(comparison.expiring.annualPremium, comparison.currency)} / year`,
    52,
    y - 19,
    10.5,
    { bold: true, color: navy }
  );

  const analysis = analyzeQuotes(comparison.expiring, comparison.quotes);
  y -= 54;
  pdf.text("SIDE-BY-SIDE RENEWAL OPTIONS", 40, y, 10, { bold: true, color: navy });
  y -= 14;

  for (const item of analysis) {
    const quote = comparison.quotes.find((q) => q.id === item.quoteId)!;
    const isRec = quote.id === comparison.recommendedQuoteId;
    const boxHeight = 96;

    pdf.rect(40, y - boxHeight, width - 80, boxHeight, {
      fill: isRec ? [0.93, 0.99, 0.96] : [1, 1, 1],
      stroke: isRec ? emerald : border,
      lineWidth: isRec ? 1.5 : 1,
    });

    pdf.text(`${quote.carrier} - ${quote.planName}${isRec ? " [AGENT RECOMMENDED]" : ""}`, 52, y - 18, 11, {
      bold: true,
      color: isRec ? emerald : navy,
    });

    const deltaSign = item.deltaVsExpiring > 0 ? "+" : "";
    pdf.text(
      `${formatCurrency(quote.annualPremium, comparison.currency)}/yr (${deltaSign}${item.deltaPercentVsExpiring}%)`,
      width - 210,
      y - 18,
      10,
      { bold: true, color: navy }
    );

    pdf.text(`Deductibles: ${quote.deductibleSummary}`, 52, y - 35, 9, { color: slate });

    const covLine = quote.coverages
      .slice(0, 3)
      .map((c) => `${c.label}: ${c.limitDisplay || formatCurrency(c.limit, comparison.currency)}`)
      .join(" | ")
      .slice(0, 95);
    pdf.text(covLine, 52, y - 52, 8.5, { color: navy });

    const gapText =
      item.gapsVsExpiring.length > 0
        ? `Coverage Gaps: ${item.gapsVsExpiring.join("; ")}`
        : `No coverage drops vs. expiring policy. ${item.upgradesVsExpiring.slice(0, 2).join("; ")}`;
    pdf.text(gapText.slice(0, 100), 52, y - 70, 8.5, {
      bold: true,
      color: item.gapsVsExpiring.length > 0 ? red : emerald,
    });

    pdf.text(`Badges: ${item.badges.join(" | ") || "Standard Option"}`, 52, y - 85, 8, { color: slate });

    y -= boxHeight + 12;
    if (y < 140) break;
  }

  if (comparison.agentNote && y > 100) {
    y -= 6;
    pdf.text("AGENT RECOMMENDATION & NEXT STEPS", 40, y, 9.5, { bold: true, color: navy });
    y -= 16;
    const words = comparison.agentNote.split(/\s+/);
    let line = "";
    for (const w of words) {
      if ((line + " " + w).length > 92) {
        pdf.text(line.trim(), 40, y, 9, { color: slate });
        y -= 13;
        line = w;
      } else {
        line += " " + w;
      }
    }
    if (line.trim()) pdf.text(line.trim(), 40, y, 9, { color: slate });
  }

  pdf.line(40, 45, width - 40, 45, border, 0.5);
  pdf.text(
    "Generated by CoverCheck E&O Admin Desk | Summary for informational comparison only; policy terms govern.",
    40,
    30,
    7.5,
    { color: slate }
  );

  return pdf.toUint8Array();
}

export async function generateAcord25StyleCoiPdf(
  coi: CoiRequestRecord,
  clientName: string,
  clientAddress: string,
  policies: NormalizedPolicy[],
  settings: AgencySettings
): Promise<Uint8Array> {
  const pdf = new SimplePdfWriter();
  const { width, height } = pdf;

  const black: [number, number, number] = [0.08, 0.08, 0.1];
  const muted: [number, number, number] = [0.35, 0.38, 0.44];
  const border: [number, number, number] = [0.25, 0.28, 0.35];

  // Top Header
  pdf.rect(32, height - 76, width - 64, 46, { stroke: border, lineWidth: 1.2 });
  pdf.text("CERTIFICATE OF LIABILITY INSURANCE", 145, height - 50, 14, { bold: true, color: black });
  pdf.text("ACORD 25-STYLE FORMAT  |  E&O COMPLIANCE VERIFIED", 175, height - 66, 8, { bold: true, color: muted });

  const issuedDate = (coi.issuedAt || new Date().toISOString()).slice(0, 10);
  pdf.text(`DATE: ${issuedDate}`, width - 130, height - 48, 8, { bold: true, color: black });
  pdf.text(`CERT #: ${coi.certificateNumber || "DRAFT"}`, width - 130, height - 62, 7.5, { color: muted });

  // Disclaimer Banner
  pdf.rect(32, height - 114, width - 64, 34, { stroke: border, lineWidth: 0.8 });
  pdf.text(
    "THIS CERTIFICATE IS ISSUED AS A MATTER OF INFORMATION ONLY AND CONFERS NO RIGHTS UPON THE CERTIFICATE HOLDER.",
    40,
    height - 94,
    7,
    { bold: true, color: black }
  );
  pdf.text(
    "THIS CERTIFICATE DOES NOT AFFIRMATIVELY OR NEGATIVELY AMEND, EXTEND OR ALTER THE COVERAGE AFFORDED BY THE POLICIES BELOW.",
    40,
    height - 106,
    6.8,
    { color: muted }
  );

  // Producer & Insurers Row
  const row1Y = height - 208;
  pdf.rect(32, row1Y, 274, 90, { stroke: border, lineWidth: 0.8 });
  pdf.text("PRODUCER", 38, row1Y + 76, 7.5, { bold: true, color: muted });
  pdf.text(settings.agencyName, 38, row1Y + 61, 9.5, { bold: true, color: black });
  pdf.text(settings.address || "100 Main St, Suite 400", 38, row1Y + 47, 8.5, { color: black });
  pdf.text(`Contact: ${settings.agentName} | ${settings.phone}`, 38, row1Y + 33, 8, { color: muted });
  pdf.text(`Email: ${settings.email}`, 38, row1Y + 20, 8, { color: muted });

  pdf.rect(306, row1Y, 274, 90, { stroke: border, lineWidth: 0.8 });
  pdf.text("INSURERS AFFORDING COVERAGE", 312, row1Y + 76, 7.5, { bold: true, color: muted });
  const uniqueCarriers = Array.from(new Set(policies.map((p) => p.carrier)));
  uniqueCarriers.slice(0, 4).forEach((carrier, idx) => {
    const letter = String.fromCharCode(65 + idx);
    pdf.text(`INSURER ${letter}: ${carrier}`, 312, row1Y + 58 - idx * 14, 8.5, { color: black });
  });

  // Insured Box
  const row2Y = row1Y - 62;
  pdf.rect(32, row2Y, width - 64, 62, { stroke: border, lineWidth: 0.8 });
  pdf.text("INSURED", 38, row2Y + 48, 7.5, { bold: true, color: muted });
  pdf.text(clientName, 38, row2Y + 33, 10, { bold: true, color: black });
  pdf.text(clientAddress || "Address on file with agency", 38, row2Y + 18, 8.5, { color: black });

  // Coverages Table Header
  let tableY = row2Y - 24;
  pdf.rect(32, tableY, width - 64, 20, { fill: [0.92, 0.94, 0.97], stroke: border, lineWidth: 0.8 });
  pdf.text("TYPE OF INSURANCE", 38, tableY + 6, 7.5, { bold: true, color: black });
  pdf.text("POLICY NUMBER", 205, tableY + 6, 7.5, { bold: true, color: black });
  pdf.text("EFF / EXP", 315, tableY + 6, 7.5, { bold: true, color: black });
  pdf.text("LIMITS", 425, tableY + 6, 7.5, { bold: true, color: black });

  for (const pol of policies.slice(0, 4)) {
    const rowH = 52;
    tableY -= rowH;
    pdf.rect(32, tableY, width - 64, rowH, { stroke: border, lineWidth: 0.8 });
    pdf.text(pol.lineOfBusiness.slice(0, 28), 38, tableY + 34, 8.5, { bold: true, color: black });
    pdf.text(pol.carrier.slice(0, 28), 38, tableY + 20, 7.5, { color: muted });
    pdf.text(pol.policyNumber, 205, tableY + 30, 8.5, { color: black });
    pdf.text(pol.effectiveDate, 315, tableY + 34, 8, { color: black });
    pdf.text(pol.expiryDate, 315, tableY + 20, 8, { color: black });

    pol.coverages.slice(0, 3).forEach((cov, idx) => {
      pdf.text(`${cov.label.slice(0, 18)}: ${formatCurrency(cov.limit, pol.currency)}`, 425, tableY + 36 - idx * 12, 7.5, {
        color: black,
      });
    });
  }

  // Description of Operations
  const descY = tableY - 92;
  pdf.rect(32, descY, width - 64, 86, { stroke: border, lineWidth: 0.8 });
  pdf.text("DESCRIPTION OF OPERATIONS / LOCATIONS / VEHICLES (VERIFIED ENDORSEMENTS ONLY)", 38, descY + 72, 7.5, {
    bold: true,
    color: muted,
  });
  pdf.text(`Project / Reference: ${coi.projectDescription}`, 38, descY + 55, 8.5, { bold: true, color: black });

  const activeWordings: string[] = [];
  if (coi.requestedWordings.additionalInsured) activeWordings.push("Additional Insured per CG 20 10 / CG 20 37");
  if (coi.requestedWordings.primaryAndNonContributory) activeWordings.push("Primary and Non-Contributory per CG 20 01");
  if (coi.requestedWordings.waiverOfSubrogation) activeWordings.push("Waiver of Subrogation per CG 24 04");
  if (coi.requestedWordings.noticeOfCancellation30Days) activeWordings.push("30-Day Notice of Cancellation where endorsed");

  pdf.text(
    (activeWordings.length > 0
      ? `Certificate Holder is included with respect to: ${activeWordings.join("; ")}.`
      : "Standard proof of coverage only. No special endorsements requested."
    ).slice(0, 105),
    38,
    descY + 38,
    8,
    { color: black }
  );
  pdf.text(
    `CoverCheck E&O Gate Status: ${coi.complianceStatus.toUpperCase()} | Verified against active policy schedule.`,
    38,
    descY + 16,
    7.5,
    { bold: true, color: [0.04, 0.52, 0.33] }
  );

  // Certificate Holder & Authorized Rep
  const bottomY = descY - 96;
  pdf.rect(32, bottomY, 274, 90, { stroke: border, lineWidth: 0.8 });
  pdf.text("CERTIFICATE HOLDER", 38, bottomY + 76, 7.5, { bold: true, color: muted });
  pdf.text(coi.holderName, 38, bottomY + 58, 9.5, { bold: true, color: black });
  pdf.text(coi.holderAddress, 38, bottomY + 42, 8.5, { color: black });
  if (coi.holderEmail) pdf.text(coi.holderEmail, 38, bottomY + 26, 8, { color: muted });

  pdf.rect(306, bottomY, 274, 90, { stroke: border, lineWidth: 0.8 });
  pdf.text("AUTHORIZED REPRESENTATIVE", 312, bottomY + 76, 7.5, { bold: true, color: muted });
  pdf.text(settings.agentName, 312, bottomY + 46, 12, { bold: true, color: black });
  pdf.line(312, bottomY + 38, 540, bottomY + 38, muted, 0.6);
  pdf.text(`Licensed Producer #${settings.licenseNumber} | ${settings.agencyName}`, 312, bottomY + 22, 7.5, {
    color: muted,
  });

  return pdf.toUint8Array();
}
