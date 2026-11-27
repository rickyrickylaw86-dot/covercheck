export type PracticeType = "pc" | "commercial" | "life_takaful";
export type PracticeFilter = "all" | PracticeType;
export type CurrencyCode = "USD" | "MYR" | "SGD";
export type SeverityLevel = "CRITICAL" | "WARNING" | "INFO";

export interface CoverageItem {
  code: string;
  label: string;
  limit: number; // numeric value in policy currency (0 if N/A or text-only)
  limitDisplay: string;
  deductible?: number;
  deductibleDisplay?: string;
  coPaymentPercent?: number;
}

export interface EndorsementItem {
  code: string;
  name: string;
  included: boolean;
  notes?: string;
}

export interface NormalizedPolicy {
  insuredName: string;
  insuredAddress: string;
  policyNumber: string;
  carrier: string;
  practice: PracticeType;
  lineOfBusiness: string;
  effectiveDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  currency: CurrencyCode;
  annualPremium: number;
  coverages: CoverageItem[];
  endorsements: EndorsementItem[];
  exclusions: string[];
  additionalInsureds?: string[];
  rawText?: string;
}

export interface DiffFinding {
  id: string;
  category:
    | "LIMIT_DROP"
    | "COVERAGE_REMOVED"
    | "DEDUCTIBLE_HIKE"
    | "ENDORSEMENT_MISSING"
    | "DATE_GAP"
    | "INSURED_MISMATCH"
    | "PREMIUM_CHANGE"
    | "NEW_EXCLUSION"
    | "IMPROVEMENT";
  severity: SeverityLevel;
  field: string;
  title: string;
  expiringValue: string;
  renewalValue: string;
  eoImpact: string;
  recommendation: string;
}

export interface PolicyDiffSummary {
  findings: DiffFinding[];
  riskScore: number; // 0-100
  criticalCount: number;
  warningCount: number;
  infoCount: number;
  premiumDelta: number;
  premiumDeltaPercent: number;
  carrierEmail: string;
}

export interface QuoteOption {
  id: string;
  carrier: string;
  planName: string;
  annualPremium: number;
  currency: CurrencyCode;
  deductibleSummary: string;
  coverages: CoverageItem[];
  endorsements: EndorsementItem[];
  highlights: string[];
  notes?: string;
}

export interface QuoteAnalysisItem {
  quoteId: string;
  carrier: string;
  planName: string;
  annualPremium: number;
  deltaVsExpiring: number;
  deltaPercentVsExpiring: number;
  badges: string[];
  gapsVsExpiring: string[];
  upgradesVsExpiring: string[];
  coverageScore: number;
}

export interface QuoteComparisonRecord {
  id: string;
  clientId: string;
  clientName?: string;
  practice: PracticeType;
  title: string;
  currency: CurrencyCode;
  expiring: NormalizedPolicy;
  quotes: QuoteOption[];
  recommendedQuoteId: string;
  agentNote: string;
  createdAt: string;
}

export interface CoiRequiredLimits {
  glEachOccurrence?: number;
  glGeneralAggregate?: number;
  autoCombinedSingleLimit?: number;
  umbrellaEachOccurrence?: number;
  workersCompEachAccident?: number;
}

export interface CoiRequestedWordings {
  additionalInsured: boolean;
  primaryAndNonContributory: boolean;
  waiverOfSubrogation: boolean;
  noticeOfCancellation30Days: boolean;
}

export interface CoiComplianceRuleResult {
  rule: string;
  status: "pass" | "warning" | "blocked";
  requested: string;
  actual: string;
  message: string;
}

export interface CoiComplianceResult {
  overallStatus: "pass" | "warning" | "blocked";
  checks: CoiComplianceRuleResult[];
  matchedPolicies: Array<{
    policyNumber: string;
    carrier: string;
    lineOfBusiness: string;
    effectiveDate: string;
    expiryDate: string;
  }>;
  carrierEndorsementEmail?: string;
  clientHoldMessage?: string;
}

export interface CoiRequestRecord {
  id: string;
  clientId: string;
  clientName?: string;
  clientSlug?: string;
  holderName: string;
  holderAddress: string;
  holderEmail: string;
  projectDescription: string;
  requiredLimits: CoiRequiredLimits;
  requestedWordings: CoiRequestedWordings;
  complianceResult: CoiComplianceResult;
  complianceStatus: "pass" | "warning" | "blocked";
  workflowStatus: "pending" | "approved" | "issued" | "rejected";
  certificateNumber: string | null;
  issuedAt: string | null;
  createdAt: string;
}

export interface AgencySettings {
  agencyName: string;
  agentName: string;
  licenseNumber: string;
  email: string;
  phone: string;
  address: string;
  defaultPractice: PracticeFilter;
  llmProvider: "none" | "openai" | "gemini";
  llmModel: string;
  llmApiKey: string;
}

export interface PolicyCheckRecord {
  id: string;
  clientId: string | null;
  clientName?: string;
  practice: PracticeType;
  title: string;
  expiring: NormalizedPolicy;
  renewal: NormalizedPolicy;
  findings: DiffFinding[];
  riskScore: number;
  criticalCount: number;
  warningCount: number;
  status: "open" | "carrier_emailed" | "resolved";
  reviewerNotes: string;
  signedOffBy: string | null;
  signedOffAt: string | null;
  createdAt: string;
}

export interface AuditLogRecord {
  id: string;
  entityType: "policy_check" | "quote_comparison" | "coi_request" | "settings";
  entityId: string;
  action: string;
  actor: string;
  details: string;
  createdAt: string;
}
