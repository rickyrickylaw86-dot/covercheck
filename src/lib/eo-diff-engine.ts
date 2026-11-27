import { DiffFinding, NormalizedPolicy, PolicyDiffSummary } from "./types";
import { formatCurrency } from "./format";

function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function daysBetween(dateA: string, dateB: string): number | null {
  if (!dateA || !dateB) return null;
  const a = Date.parse(dateA);
  const b = Date.parse(dateB);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function comparePolicies(
  expiring: NormalizedPolicy,
  renewal: NormalizedPolicy,
  agencyName = "CoverCheck Agency"
): PolicyDiffSummary {
  const findings: DiffFinding[] = [];
  const currency = renewal.currency || expiring.currency || "USD";
  let seq = 1;
  const nextId = () => `finding-${seq++}`;

  // 1. Named Insured typo / mismatch
  if (
    expiring.insuredName &&
    renewal.insuredName &&
    expiring.insuredName.trim().toLowerCase() !== renewal.insuredName.trim().toLowerCase()
  ) {
    findings.push({
      id: nextId(),
      category: "INSURED_MISMATCH",
      severity: "WARNING",
      field: "Named Insured",
      title: "Named Insured spelling changed on renewal",
      expiringValue: expiring.insuredName,
      renewalValue: renewal.insuredName,
      eoImpact: "Misspelled named insured can delay claims settlement or cause lender/certificate rejections.",
      recommendation: "Request carrier endorsement to correct Named Insured spelling to match expiring declarations.",
    });
  }

  // 2. Coverage Period Gap check
  const gapDays = daysBetween(expiring.expiryDate, renewal.effectiveDate);
  if (gapDays !== null && gapDays > 0) {
    findings.push({
      id: nextId(),
      category: "DATE_GAP",
      severity: "CRITICAL",
      field: "Effective Date",
      title: `${gapDays}-day uninsured coverage gap detected`,
      expiringValue: `Expires ${expiring.expiryDate}`,
      renewalValue: `Effective ${renewal.effectiveDate}`,
      eoImpact: "Any loss occurring during the uninsured gap is uncovered and creates immediate E&O liability.",
      recommendation: `Instruct ${renewal.carrier} to backdate renewal effective date to ${expiring.expiryDate}.`,
    });
  }

  // 3. Coverages: Limit drops, removals, deductible hikes, co-payment additions
  const renewalCoverageMap = new Map(renewal.coverages.map((c) => [normalizeKey(c.label), c]));

  for (const expCov of expiring.coverages) {
    const key = normalizeKey(expCov.label);
    const renCov = renewalCoverageMap.get(key);

    if (!renCov) {
      findings.push({
        id: nextId(),
        category: "COVERAGE_REMOVED",
        severity: "CRITICAL",
        field: expCov.label,
        title: `Coverage removed: ${expCov.label}`,
        expiringValue: expCov.limitDisplay || formatCurrency(expCov.limit, currency),
        renewalValue: "Not Included",
        eoImpact: "Silent removal of an existing coverage line is one of the top causes of agent E&O claims.",
        recommendation: "Confirm with underwriter immediately or obtain written client sign-off acknowledging removal.",
      });
      continue;
    }

    // Limit drop
    if (expCov.limit > 0 && renCov.limit < expCov.limit) {
      const dropPct = Math.round(((expCov.limit - renCov.limit) / expCov.limit) * 100);
      findings.push({
        id: nextId(),
        category: "LIMIT_DROP",
        severity: "CRITICAL",
        field: expCov.label,
        title: `${expCov.label} limit reduced by ${dropPct}%`,
        expiringValue: formatCurrency(expCov.limit, currency),
        renewalValue: formatCurrency(renCov.limit, currency),
        eoImpact: `Client loses ${formatCurrency(expCov.limit - renCov.limit, currency)} in protection without explicit consent.`,
        recommendation: `Request renewal re-quote restoring ${expCov.label} to ${formatCurrency(expCov.limit, currency)}.`,
      });
    }

    // Deductible hike
    const expDed = expCov.deductible ?? 0;
    const renDed = renCov.deductible ?? 0;
    if (renDed > expDed) {
      const isSevere =
        expDed === 0 ||
        renDed >= expDed * 2 ||
        (renCov.deductibleDisplay && renCov.deductibleDisplay.includes("%") && !(expCov.deductibleDisplay || "").includes("%"));
      findings.push({
        id: nextId(),
        category: "DEDUCTIBLE_HIKE",
        severity: isSevere ? "CRITICAL" : "WARNING",
        field: `${expCov.label} Deductible`,
        title: `${expCov.label} deductible increased`,
        expiringValue: expCov.deductibleDisplay || formatCurrency(expDed, currency),
        renewalValue: renCov.deductibleDisplay || formatCurrency(renDed, currency),
        eoImpact: "Unexpected out-of-pocket jump (especially flat-to-percentage wind/hail or medical deductibles) drives client disputes at claim time.",
        recommendation: "Alert client before binding or request deductible buy-back option from carrier.",
      });
    }

    // Co-payment introduced or increased
    const expCoPay = expCov.coPaymentPercent ?? 0;
    const renCoPay = renCov.coPaymentPercent ?? 0;
    if (renCoPay > expCoPay) {
      findings.push({
        id: nextId(),
        category: "DEDUCTIBLE_HIKE",
        severity: "CRITICAL",
        field: `${expCov.label} Co-Payment`,
        title: `Co-payment introduced/increased on ${expCov.label}`,
        expiringValue: expCoPay === 0 ? "0% (Full Cover)" : `${expCoPay}%`,
        renewalValue: `${renCoPay}% Co-Payment`,
        eoImpact: "Clients expecting cashless/as-charged coverage face surprise hospital bills.",
        recommendation: "Review alternative zero-co-payment plans or document client acknowledgement in writing.",
      });
    }
  }

  // 4. Endorsements / Riders missing
  const renewalEndorsementKeys = new Set(
    renewal.endorsements.filter((e) => e.included).map((e) => normalizeKey(e.name))
  );

  for (const expEnd of expiring.endorsements.filter((e) => e.included)) {
    const key = normalizeKey(expEnd.name);
    if (!renewalEndorsementKeys.has(key)) {
      findings.push({
        id: nextId(),
        category: "ENDORSEMENT_MISSING",
        severity: "CRITICAL",
        field: "Endorsement / Rider",
        title: `Dropped endorsement/rider: ${expEnd.name}`,
        expiringValue: "Included",
        renewalValue: "Missing on Renewal",
        eoImpact: "Missing endorsements (e.g., Waiver of Subrogation, Water Backup, Cancer Rider) frequently trigger contract breaches or denied claims.",
        recommendation: `Request underwriter to re-attach "${expEnd.name}" prior to renewal effective date.`,
      });
    }
  }

  // 5. New Exclusions added
  const expiringExclusions = new Set(expiring.exclusions.map((e) => normalizeKey(e)));
  for (const renExcl of renewal.exclusions) {
    if (!expiringExclusions.has(normalizeKey(renExcl))) {
      findings.push({
        id: nextId(),
        category: "NEW_EXCLUSION",
        severity: "WARNING",
        field: "Exclusion",
        title: `New exclusion added: ${renExcl}`,
        expiringValue: "Not Excluded",
        renewalValue: renExcl,
        eoImpact: "Restrictive renewal exclusions narrow coverage silently unless highlighted to the insured.",
        recommendation: "Highlight this new exclusion in the client renewal summary and obtain acknowledgement.",
      });
    }
  }

  // 6. Premium Change
  const premiumDelta = renewal.annualPremium - expiring.annualPremium;
  const premiumDeltaPercent =
    expiring.annualPremium > 0 ? Math.round((premiumDelta / expiring.annualPremium) * 1000) / 10 : 0;

  if (premiumDeltaPercent >= 15) {
    findings.push({
      id: nextId(),
      category: "PREMIUM_CHANGE",
      severity: "WARNING",
      field: "Annual Premium",
      title: `Renewal premium increased by +${premiumDeltaPercent}%`,
      expiringValue: formatCurrency(expiring.annualPremium, currency),
      renewalValue: formatCurrency(renewal.annualPremium, currency),
      eoImpact: "Double-digit rate increases trigger client churn if not proactively remarketed.",
      recommendation: "Run a multi-carrier Renewal Quote Comparison Pack to present alternatives.",
    });
  } else if (premiumDelta !== 0) {
    findings.push({
      id: nextId(),
      category: "PREMIUM_CHANGE",
      severity: "INFO",
      field: "Annual Premium",
      title: `Premium ${premiumDelta > 0 ? "increased" : "decreased"} by ${premiumDelta > 0 ? "+" : ""}${premiumDeltaPercent}%`,
      expiringValue: formatCurrency(expiring.annualPremium, currency),
      renewalValue: formatCurrency(renewal.annualPremium, currency),
      eoImpact: "Standard renewal rate adjustment.",
      recommendation: "Include rate change summary in renewal review email.",
    });
  }

  // Sort by severity: CRITICAL -> WARNING -> INFO
  const rank = { CRITICAL: 0, WARNING: 1, INFO: 2 };
  findings.sort((a, b) => rank[a.severity] - rank[b.severity]);

  const criticalCount = findings.filter((f) => f.severity === "CRITICAL").length;
  const warningCount = findings.filter((f) => f.severity === "WARNING").length;
  const infoCount = findings.filter((f) => f.severity === "INFO").length;
  const riskScore = Math.min(100, criticalCount * 28 + warningCount * 12 + infoCount * 3);

  const carrierEmail = generateCarrierCorrectionEmail(expiring, renewal, findings, agencyName);

  return {
    findings,
    riskScore,
    criticalCount,
    warningCount,
    infoCount,
    premiumDelta,
    premiumDeltaPercent,
    carrierEmail,
  };
}

export function generateCarrierCorrectionEmail(
  expiring: NormalizedPolicy,
  renewal: NormalizedPolicy,
  findings: DiffFinding[],
  agencyName = "CoverCheck Agency"
): string {
  const actionable = findings.filter((f) => f.severity === "CRITICAL" || f.severity === "WARNING");
  const bulletLines =
    actionable.length > 0
      ? actionable
          .map(
            (f, idx) =>
              `${idx + 1}. [${f.severity}] ${f.field}: Expiring was "${f.expiringValue}", Renewal shows "${f.renewalValue}". Action requested: ${f.recommendation}`
          )
          .join("\n")
      : "No critical coverage discrepancies found. Please confirm renewal binding documents.";

  return `Subject: Renewal Correction Request — ${expiring.insuredName} (Policy #${renewal.policyNumber})

Hello ${renewal.carrier} Underwriting Team,

We completed our pre-renewal E&O policy audit comparing expiring policy #${expiring.policyNumber} against renewal policy #${renewal.policyNumber} for ${expiring.insuredName} (${renewal.lineOfBusiness}).

Please review and correct the following discrepancies prior to the ${renewal.effectiveDate || expiring.expiryDate} effective date:

${bulletLines}

Please send an updated renewal declarations page or confirm pricing options for restoring expiring terms at your earliest convenience.

Best regards,
${agencyName}`;
}
