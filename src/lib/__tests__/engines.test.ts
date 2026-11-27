import { describe, expect, it } from "vitest";
import { SAMPLE_CHECK_PRESETS } from "../sample-docs";
import { parsePolicyText } from "../policy-parser";
import { comparePolicies } from "../eo-diff-engine";
import { analyzeQuotes, generateClientSummary } from "../quote-compare";
import { evaluateCoiRequest } from "../coi-compliance";
import { generateAcord25StyleCoiPdf, generateClientComparisonPdf } from "../pdf-generator";
import { AgencySettings, CoiRequestRecord, NormalizedPolicy, QuoteComparisonRecord, QuoteOption } from "../types";

const MOCK_SETTINGS: AgencySettings = {
  agencyName: "Meridian Shield Insurance Agency",
  agentName: "Alex Rivera, CIC",
  licenseNumber: "AGY-884120",
  email: "service@meridianshield.example",
  phone: "+1 (512) 555-0194",
  address: "400 Congress Ave, Austin, TX",
  defaultPractice: "all",
  llmProvider: "none",
  llmModel: "",
  llmApiKey: "",
};

const byId = (id: string) => SAMPLE_CHECK_PRESETS.find((p) => p.id === id)!;

describe("Deterministic Policy Parser", () => {
  it("parses P&C Homeowners, Commercial GL, and MYR/SGD Medical/Takaful samples accurately", () => {
    const pc = parsePolicyText(byId("pc-homeowners").expiringText, "pc").policy;
    expect(pc.insuredName).toBe("Sarah Chen & David Chen");
    expect(pc.currency).toBe("USD");
    expect(pc.annualPremium).toBe(2480);
    expect(pc.coverages.length).toBe(5);
    expect(pc.endorsements.length).toBe(3);

    const takaful = parsePolicyText(byId("life-takaful-my").renewalText, "life_takaful").policy;
    expect(takaful.currency).toBe("MYR");
    expect(takaful.annualPremium).toBe(5480);
    expect(takaful.coverages[0].coPaymentPercent).toBe(10);

    const sg = parsePolicyText(byId("life-aia-sg").renewalText, "life_takaful").policy;
    expect(sg.currency).toBe("SGD");
    expect(sg.annualPremium).toBe(3980);
  });
});

describe("E&O Policy Diff Engine", () => {
  it("catches P&C wind/hail deductible hike, liability drop, missing Water Backup, and insured typo", () => {
    const exp = parsePolicyText(byId("pc-homeowners").expiringText, "pc").policy;
    const ren = parsePolicyText(byId("pc-homeowners").renewalText, "pc").policy;
    const diff = comparePolicies(exp, ren, MOCK_SETTINGS.agencyName);

    expect(diff.criticalCount).toBeGreaterThanOrEqual(4);
    expect(diff.findings.some((f) => f.category === "INSURED_MISMATCH")).toBe(true);
    expect(diff.findings.some((f) => f.category === "LIMIT_DROP")).toBe(true);
    expect(diff.findings.some((f) => f.category === "DEDUCTIBLE_HIKE")).toBe(true);
    expect(diff.findings.some((f) => f.category === "ENDORSEMENT_MISSING")).toBe(true);
    expect(diff.findings.some((f) => f.category === "NEW_EXCLUSION")).toBe(true);
    expect(diff.carrierEmail).toContain("Renewal Correction Request");
  });

  it("catches Commercial GL uninsured date gap and dropped Waiver of Subrogation", () => {
    const exp = parsePolicyText(byId("commercial-gl").expiringText, "commercial").policy;
    const ren = parsePolicyText(byId("commercial-gl").renewalText, "commercial").policy;
    const diff = comparePolicies(exp, ren, MOCK_SETTINGS.agencyName);

    expect(diff.findings.some((f) => f.category === "DATE_GAP" && f.severity === "CRITICAL")).toBe(true);
    expect(diff.findings.some((f) => f.category === "ENDORSEMENT_MISSING" && f.title.includes("Waiver of Subrogation"))).toBe(true);
  });

  it("catches APAC Medical/Takaful 10% co-payment introduction and dropped Cancer Rider", () => {
    const exp = parsePolicyText(byId("life-takaful-my").expiringText, "life_takaful").policy;
    const ren = parsePolicyText(byId("life-takaful-my").renewalText, "life_takaful").policy;
    const diff = comparePolicies(exp, ren, MOCK_SETTINGS.agencyName);

    expect(diff.findings.some((f) => f.title.toLowerCase().includes("co-payment"))).toBe(true);
    expect(diff.findings.some((f) => f.title.includes("Outpatient Cancer"))).toBe(true);
  });

  it("catches Chubb Commercial Cyber sub-limit drop and Progressive Auto liability drop", () => {
    const cyberDiff = comparePolicies(
      parsePolicyText(byId("commercial-chubb-cyber").expiringText, "commercial").policy,
      parsePolicyText(byId("commercial-chubb-cyber").renewalText, "commercial").policy
    );
    expect(cyberDiff.findings.some((f) => f.category === "LIMIT_DROP")).toBe(true);

    const autoDiff = comparePolicies(
      parsePolicyText(byId("pc-progressive-auto").expiringText, "pc").policy,
      parsePolicyText(byId("pc-progressive-auto").renewalText, "pc").policy
    );
    expect(autoDiff.findings.some((f) => f.category === "LIMIT_DROP")).toBe(true);
  });
});

describe("Quote Comparison & Client Copy", () => {
  it("identifies lowest premium, coverage gaps, and generates Email & WhatsApp summaries", () => {
    const exp = parsePolicyText(byId("life-takaful-my").expiringText, "life_takaful").policy;
    const quotes: QuoteOption[] = [
      {
        id: "q1",
        carrier: "Carrier A",
        planName: "Budget Co-Pay",
        annualPremium: 4100,
        currency: "MYR",
        deductibleSummary: "10% Co-Pay",
        coverages: [
          { code: "annual", label: "Annual Hospital & Surgical Limit", limit: 1000000, limitDisplay: "MYR 1,000,000", coPaymentPercent: 10 },
        ],
        endorsements: [],
        highlights: [],
      },
      {
        id: "q2",
        carrier: "Carrier B",
        planName: "Full Cashless",
        annualPremium: 4800,
        currency: "MYR",
        deductibleSummary: "0% Co-Pay",
        coverages: exp.coverages,
        endorsements: exp.endorsements,
        highlights: [],
      },
    ];

    const analysis = analyzeQuotes(exp, quotes);
    expect(analysis[0].badges).toContain("Lowest Premium");
    expect(analysis[0].gapsVsExpiring.length).toBeGreaterThan(0);
    expect(analysis[1].badges).toContain("Broadest Coverage");

    const wa = generateClientSummary({
      clientName: "Ahmad Faris",
      currency: "MYR",
      expiring: exp,
      quotes,
      analysis,
      recommendedQuoteId: "q2",
      agentNote: "Zero co-payment keeps your family protected.",
      agencyName: MOCK_SETTINGS.agencyName,
      agentName: MOCK_SETTINGS.agentName,
      channel: "whatsapp",
    });
    expect(wa).toContain("Carrier B");
    expect(wa).toContain("RM 4,800");
  });
});

describe("COI Compliance Gate", () => {
  const activeGl: NormalizedPolicy = {
    insuredName: "Apex Mechanical Contractors LLC",
    insuredAddress: "1200 Industrial Pkwy, Columbus, OH",
    policyNumber: "CGL-901124-26",
    carrier: "Hartford Fire Insurance Co.",
    practice: "commercial",
    lineOfBusiness: "Commercial General Liability",
    effectiveDate: "2026-06-01",
    expiryDate: "2027-06-01",
    currency: "USD",
    annualPremium: 14200,
    coverages: [
      { code: "occ", label: "Each Occurrence Limit", limit: 1000000, limitDisplay: "$1,000,000" },
      { code: "agg", label: "General Aggregate Limit", limit: 2000000, limitDisplay: "$2,000,000" },
    ],
    endorsements: [
      { code: "ai", name: "Additional Insured - Blanket (CG 20 10 / CG 20 37)", included: true },
    ],
    exclusions: [],
  };

  it("passes compliant requests and blocks requests exceeding limits or missing endorsements", () => {
    const pass = evaluateCoiRequest(
      {
        clientName: "Apex Mechanical Contractors LLC",
        holderName: "Turner Construction",
        projectDescription: "HVAC Retrofit",
        requiredLimits: { glEachOccurrence: 1000000, glGeneralAggregate: 2000000 },
        requestedWordings: {
          additionalInsured: true,
          primaryAndNonContributory: false,
          waiverOfSubrogation: false,
          noticeOfCancellation30Days: false,
        },
        referenceDate: "2026-11-26",
      },
      [activeGl]
    );
    expect(pass.overallStatus).toBe("pass");

    const blocked = evaluateCoiRequest(
      {
        clientName: "Apex Mechanical Contractors LLC",
        holderName: "Metro GC",
        projectDescription: "Airport Subcontract",
        requiredLimits: { glEachOccurrence: 2000000 },
        requestedWordings: {
          additionalInsured: true,
          primaryAndNonContributory: false,
          waiverOfSubrogation: true,
          noticeOfCancellation30Days: false,
        },
        referenceDate: "2026-11-26",
      },
      [activeGl]
    );
    expect(blocked.overallStatus).toBe("blocked");
    expect(blocked.carrierEndorsementEmail).toContain("Endorsement / Limit Quote Request");
  });
});

describe("PDF Generators (pdf-lib)", () => {
  it("generates valid PDF bytes for both Client Comparison Pack and ACORD 25 COI", async () => {
    const exp = parsePolicyText(SAMPLE_CHECK_PRESETS[0].expiringText, "pc").policy;
    const comp: QuoteComparisonRecord = {
      id: "qc-test",
      clientId: "cli-1",
      clientName: "Sarah & David Chen",
      practice: "pc",
      title: "2026 Homeowners Comparison",
      currency: "USD",
      expiring: exp,
      quotes: [
        {
          id: "q1",
          carrier: "Safeco",
          planName: "Premier",
          annualPremium: 2690,
          currency: "USD",
          deductibleSummary: "$1,000 Flat",
          coverages: exp.coverages,
          endorsements: exp.endorsements,
          highlights: [],
        },
      ],
      recommendedQuoteId: "q1",
      agentNote: "Best coverage and price.",
      createdAt: new Date().toISOString(),
    };

    const packPdf = await generateClientComparisonPdf(comp, MOCK_SETTINGS);
    expect(Buffer.from(packPdf).subarray(0, 5).toString("utf-8")).toBe("%PDF-");

    const coiReq: CoiRequestRecord = {
      id: "coi-test",
      clientId: "cli-comm",
      clientName: "Apex Mechanical",
      holderName: "Turner Construction",
      holderAddress: "250 West St, Columbus, OH",
      holderEmail: "coi@turner.example",
      projectDescription: "Medical Pavilion HVAC",
      requiredLimits: { glEachOccurrence: 1000000 },
      requestedWordings: {
        additionalInsured: true,
        primaryAndNonContributory: false,
        waiverOfSubrogation: false,
        noticeOfCancellation30Days: false,
      },
      complianceResult: { overallStatus: "pass", checks: [], matchedPolicies: [] },
      complianceStatus: "pass",
      workflowStatus: "issued",
      certificateNumber: "CERT-2026-123456",
      issuedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    const coiPdf = await generateAcord25StyleCoiPdf(
      coiReq,
      "Apex Mechanical Contractors LLC",
      "1200 Industrial Pkwy, Columbus, OH",
      [exp],
      MOCK_SETTINGS
    );
    expect(Buffer.from(coiPdf).subarray(0, 5).toString("utf-8")).toBe("%PDF-");
  });
});
