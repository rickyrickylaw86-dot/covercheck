import {
  CoiComplianceResult,
  CoiComplianceRuleResult,
  CoiRequestedWordings,
  CoiRequiredLimits,
  NormalizedPolicy,
} from "./types";
import { formatCurrency } from "./format";

export interface CoiEvaluationInput {
  clientName: string;
  holderName: string;
  projectDescription: string;
  requiredLimits: CoiRequiredLimits;
  requestedWordings: CoiRequestedWordings;
  referenceDate?: string; // YYYY-MM-DD (defaults to today)
}

function findPolicyLimit(policies: NormalizedPolicy[], keywords: string[]): number {
  let maxLimit = 0;
  for (const pol of policies) {
    for (const cov of pol.coverages) {
      const hay = `${pol.lineOfBusiness} ${cov.label}`.toLowerCase();
      if (keywords.every((k) => hay.includes(k))) {
        maxLimit = Math.max(maxLimit, cov.limit);
      }
    }
  }
  return maxLimit;
}

function hasEndorsement(policies: NormalizedPolicy[], keywords: string[]): boolean {
  for (const pol of policies) {
    for (const end of pol.endorsements) {
      if (!end.included) continue;
      const hay = end.name.toLowerCase();
      if (keywords.some((k) => hay.includes(k))) {
        return true;
      }
    }
  }
  return false;
}

export function evaluateCoiRequest(
  input: CoiEvaluationInput,
  clientPolicies: NormalizedPolicy[],
  agencyName = "CoverCheck Agency"
): CoiComplianceResult {
  const checks: CoiComplianceRuleResult[] = [];
  const refDateMs = Date.parse(input.referenceDate || new Date().toISOString().slice(0, 10));

  // 1. Check active policies
  if (clientPolicies.length === 0) {
    return {
      overallStatus: "blocked",
      checks: [
        {
          rule: "Active Policy Verification",
          status: "blocked",
          requested: "Active Commercial Policy",
          actual: "No policies on file",
          message: "Cannot issue COI without at least one active policy on file.",
        },
      ],
      matchedPolicies: [],
    };
  }

  for (const pol of clientPolicies) {
    const expMs = Date.parse(pol.expiryDate);
    if (!Number.isNaN(expMs)) {
      const daysLeft = Math.round((expMs - refDateMs) / (1000 * 60 * 60 * 24));
      if (daysLeft < 0) {
        checks.push({
          rule: `Policy Active (${pol.policyNumber})`,
          status: "blocked",
          requested: "Active Policy Term",
          actual: `Expired ${pol.expiryDate}`,
          message: `${pol.lineOfBusiness} policy #${pol.policyNumber} is expired. Issuing a COI on an expired policy is a severe E&O violation.`,
        });
      } else if (daysLeft <= 15) {
        checks.push({
          rule: `Policy Term (${pol.policyNumber})`,
          status: "warning",
          requested: "Active Policy Term",
          actual: `Expires in ${daysLeft} days (${pol.expiryDate})`,
          message: `${pol.lineOfBusiness} expires soon; notify certificate holder once renewal binds.`,
        });
      } else {
        checks.push({
          rule: `Policy Active (${pol.policyNumber})`,
          status: "pass",
          requested: "Active Policy Term",
          actual: `Active through ${pol.expiryDate}`,
          message: `${pol.lineOfBusiness} is active and in force.`,
        });
      }
    }
  }

  // 2. Verify requested coverage limits
  const limitChecks: Array<{
    label: string;
    requested?: number;
    keywords: string[];
  }> = [
    { label: "GL Each Occurrence", requested: input.requiredLimits.glEachOccurrence, keywords: ["occurrence"] },
    { label: "GL General Aggregate", requested: input.requiredLimits.glGeneralAggregate, keywords: ["aggregate"] },
    {
      label: "Commercial Auto CSL",
      requested: input.requiredLimits.autoCombinedSingleLimit,
      keywords: ["auto", "combined"],
    },
    { label: "Umbrella / Excess", requested: input.requiredLimits.umbrellaEachOccurrence, keywords: ["umbrella"] },
    { label: "Workers Comp", requested: input.requiredLimits.workersCompEachAccident, keywords: ["workers"] },
  ];

  for (const lc of limitChecks) {
    if (!lc.requested || lc.requested <= 0) continue;
    const actual = findPolicyLimit(clientPolicies, lc.keywords);
    if (actual >= lc.requested) {
      checks.push({
        rule: `${lc.label} Limit`,
        status: "pass",
        requested: formatCurrency(lc.requested, "USD"),
        actual: formatCurrency(actual, "USD"),
        message: `Active limit meets or exceeds certificate holder requirement.`,
      });
    } else {
      checks.push({
        rule: `${lc.label} Limit`,
        status: "blocked",
        requested: formatCurrency(lc.requested, "USD"),
        actual: actual > 0 ? formatCurrency(actual, "USD") : "Not Carried",
        message: `E&O BLOCK: Requested ${lc.label} limit (${formatCurrency(lc.requested, "USD")}) exceeds active policy coverage (${actual > 0 ? formatCurrency(actual, "USD") : "None"}).`,
      });
    }
  }

  // 3. Verify requested special wordings against actual endorsements
  const wordingChecks: Array<{
    enabled: boolean;
    label: string;
    keywords: string[];
  }> = [
    {
      enabled: input.requestedWordings.additionalInsured,
      label: "Additional Insured (CG 20 10 / CG 20 37)",
      keywords: ["additional insured", "cg 20 10", "cg 20 37"],
    },
    {
      enabled: input.requestedWordings.primaryAndNonContributory,
      label: "Primary & Non-Contributory (CG 20 01)",
      keywords: ["primary and non-contributory", "primary & non-contributory", "cg 20 01"],
    },
    {
      enabled: input.requestedWordings.waiverOfSubrogation,
      label: "Waiver of Subrogation (CG 24 04)",
      keywords: ["waiver of subrogation", "cg 24 04"],
    },
    {
      enabled: input.requestedWordings.noticeOfCancellation30Days,
      label: "30-Day Notice of Cancellation Endorsement",
      keywords: ["30-day", "30 day", "notice of cancellation"],
    },
  ];

  for (const wc of wordingChecks) {
    if (!wc.enabled) continue;
    const present = hasEndorsement(clientPolicies, wc.keywords);
    if (present) {
      checks.push({
        rule: wc.label,
        status: "pass",
        requested: "Required on COI",
        actual: "Endorsement on Policy",
        message: `Policy includes ${wc.label}; safe to reflect in Description of Operations.`,
      });
    } else {
      checks.push({
        rule: wc.label,
        status: "blocked",
        requested: "Required on COI",
        actual: "NOT on Policy",
        message: `E&O BLOCK: Cannot type "${wc.label}" onto ACORD 25 because this endorsement is NOT attached to the active policy.`,
      });
    }
  }

  const hasBlocked = checks.some((c) => c.status === "blocked");
  const hasWarning = checks.some((c) => c.status === "warning");
  const overallStatus = hasBlocked ? "blocked" : hasWarning ? "warning" : "pass";

  let carrierEndorsementEmail: string | undefined;
  let clientHoldMessage: string | undefined;

  if (hasBlocked) {
    const blockedItems = checks.filter((c) => c.status === "blocked");
    const primaryPolicy = clientPolicies[0];
    carrierEndorsementEmail = `Subject: Endorsement / Limit Quote Request — ${input.clientName} (Policy #${primaryPolicy.policyNumber})

Hello ${primaryPolicy.carrier} Underwriting,

Our insured ${input.clientName} received a Certificate of Insurance request from ${input.holderName} for project: "${input.projectDescription}".

To comply with the contract without an E&O mismatch, please quote/issue the following updates effective immediately:
${blockedItems.map((b, i) => `${i + 1}. ${b.rule} — Requested: ${b.requested} (Current: ${b.actual})`).join("\n")}

Please send confirmation/endorsement pricing so we can release the compliant ACORD 25.

Thank you,
${agencyName}`;

    clientHoldMessage = `Hi ${input.clientName} — we received the COI request for ${input.holderName}. Before we can legally release the certificate, our compliance check flagged ${blockedItems.length} item(s) not currently on your active policy (${blockedItems.map((b) => b.rule).join(", ")}). We have already emailed the carrier for endorsement pricing and will update you shortly.`;
  }

  return {
    overallStatus,
    checks,
    matchedPolicies: clientPolicies.map((p) => ({
      policyNumber: p.policyNumber,
      carrier: p.carrier,
      lineOfBusiness: p.lineOfBusiness,
      effectiveDate: p.effectiveDate,
      expiryDate: p.expiryDate,
    })),
    carrierEndorsementEmail,
    clientHoldMessage,
  };
}
