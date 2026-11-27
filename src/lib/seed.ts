import { DatabaseSync } from "node:sqlite";
import { SAMPLE_CHECK_PRESETS } from "./sample-docs";
import { parsePolicyText } from "./policy-parser";
import { comparePolicies } from "./eo-diff-engine";
import { evaluateCoiRequest } from "./coi-compliance";
import { NormalizedPolicy, QuoteOption } from "./types";

export function seedDatabaseIfEmpty(db: DatabaseSync): void {
  const existing = db.prepare(`SELECT COUNT(*) as cnt FROM agency_settings`).get() as { cnt: number };
  if (existing.cnt > 0) return;

  const now = new Date().toISOString();

  // 1. Agency Settings
  db.prepare(
    `INSERT INTO agency_settings (id, agency_name, agent_name, license_number, email, phone, address, default_practice, llm_provider, llm_model, llm_api_key)
     VALUES (1, ?, ?, ?, ?, ?, ?, 'all', 'none', '', '')`
  ).run(
    "Meridian Shield Insurance Agency",
    "Alex Rivera, CIC",
    "AGY-884120",
    "service@meridianshield.example",
    "+1 (512) 555-0194",
    "400 Congress Ave, Suite 1200, Austin, TX 78701"
  );

  // 2. Clients across all 3 personas
  const clients = [
    {
      id: "cli-pc-chen",
      slug: "sarah-david-chen",
      name: "Sarah & David Chen",
      email: "sarah.chen@example.com",
      phone: "+1 (512) 555-0142",
      address: "418 Maple Ridge Dr, Austin, TX 78704",
      practice: "pc",
      currency: "USD",
    },
    {
      id: "cli-comm-apex",
      slug: "apex-mechanical",
      name: "Apex Mechanical Contractors LLC",
      email: "ops@apexmechanical.example",
      phone: "+1 (614) 555-0188",
      address: "1200 Industrial Pkwy, Suite 210, Columbus, OH 43228",
      practice: "commercial",
      currency: "USD",
    },
    {
      id: "cli-takaful-ahmad",
      slug: "ahmad-faris",
      name: "Ahmad Faris bin Razak",
      email: "faris.razak@example.my",
      phone: "+60 12-345 6789",
      address: "No. 18 Jalan Setia Impian, 40170 Shah Alam, Selangor",
      practice: "life_takaful",
      currency: "MYR",
    },
  ];

  const insertClient = db.prepare(
    `INSERT INTO clients (id, slug, name, email, phone, address, practice, currency, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const c of clients) {
    insertClient.run(c.id, c.slug, c.name, c.email, c.phone, c.address, c.practice, c.currency, now);
  }

  // 3. Active Policies (used by COI Compliance Gate + Quote Baselines)
  const apexGlPolicy: NormalizedPolicy = {
    insuredName: "Apex Mechanical Contractors LLC",
    insuredAddress: "1200 Industrial Pkwy, Suite 210, Columbus, OH 43228",
    policyNumber: "CGL-901124-26",
    carrier: "Hartford Fire Insurance Co.",
    practice: "commercial",
    lineOfBusiness: "Commercial General Liability",
    effectiveDate: "2026-06-01",
    expiryDate: "2027-06-01",
    currency: "USD",
    annualPremium: 14200,
    coverages: [
      { code: "each_occurrence", label: "Each Occurrence Limit", limit: 1000000, limitDisplay: "$1,000,000", deductible: 1000, deductibleDisplay: "$1,000" },
      { code: "general_aggregate", label: "General Aggregate Limit", limit: 2000000, limitDisplay: "$2,000,000", deductible: 1000, deductibleDisplay: "$1,000" },
      { code: "products_completed", label: "Products-Completed Ops Aggregate", limit: 2000000, limitDisplay: "$2,000,000" },
    ],
    endorsements: [
      { code: "additional_insured", name: "Additional Insured - Blanket (CG 20 10 / CG 20 37)", included: true },
      { code: "primary_non_contributory", name: "Primary and Non-Contributory (CG 20 01)", included: true },
    ],
    exclusions: ["Asbestos & Silica", "Cyber / Data Breach"],
  };

  const apexAutoPolicy: NormalizedPolicy = {
    insuredName: "Apex Mechanical Contractors LLC",
    insuredAddress: "1200 Industrial Pkwy, Suite 210, Columbus, OH 43228",
    policyNumber: "CA-442810-26",
    carrier: "Travelers Indemnity Co.",
    practice: "commercial",
    lineOfBusiness: "Commercial Auto Fleet",
    effectiveDate: "2026-06-01",
    expiryDate: "2027-06-01",
    currency: "USD",
    annualPremium: 9800,
    coverages: [
      { code: "auto_csl", label: "Commercial Auto Combined Single Limit", limit: 1000000, limitDisplay: "$1,000,000", deductible: 1000, deductibleDisplay: "$1,000" },
    ],
    endorsements: [{ code: "hired_non_owned", name: "Hired & Non-Owned Auto", included: true }],
    exclusions: [],
  };

  const pcPreset = SAMPLE_CHECK_PRESETS.find((p) => p.id === "pc-homeowners")!;
  const takafulPreset = SAMPLE_CHECK_PRESETS.find((p) => p.id === "life-takaful-my")!;
  const pcExp = parsePolicyText(pcPreset.expiringText, "pc").policy;
  const takafulExp = parsePolicyText(takafulPreset.expiringText, "life_takaful").policy;

  const insertPolicy = db.prepare(
    `INSERT INTO policies (id, client_id, policy_number, carrier, line_of_business, effective_date, expiry_date, annual_premium, status, structured_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
  );
  insertPolicy.run("pol-pc-1", "cli-pc-chen", pcExp.policyNumber, pcExp.carrier, pcExp.lineOfBusiness, pcExp.effectiveDate, pcExp.expiryDate, pcExp.annualPremium, JSON.stringify(pcExp), now);
  insertPolicy.run("pol-comm-gl", "cli-comm-apex", apexGlPolicy.policyNumber, apexGlPolicy.carrier, apexGlPolicy.lineOfBusiness, apexGlPolicy.effectiveDate, apexGlPolicy.expiryDate, apexGlPolicy.annualPremium, JSON.stringify(apexGlPolicy), now);
  insertPolicy.run("pol-comm-auto", "cli-comm-apex", apexAutoPolicy.policyNumber, apexAutoPolicy.carrier, apexAutoPolicy.lineOfBusiness, apexAutoPolicy.effectiveDate, apexAutoPolicy.expiryDate, apexAutoPolicy.annualPremium, JSON.stringify(apexAutoPolicy), now);
  insertPolicy.run("pol-tak-1", "cli-takaful-ahmad", takafulExp.policyNumber, takafulExp.carrier, takafulExp.lineOfBusiness, takafulExp.effectiveDate, takafulExp.expiryDate, takafulExp.annualPremium, JSON.stringify(takafulExp), now);

  // 4. Pre-seeded Policy Checks (one per persona)
  const clientByPractice: Record<string, string> = {
    pc: "cli-pc-chen",
    commercial: "cli-comm-apex",
    life_takaful: "cli-takaful-ahmad",
  };

  const insertCheck = db.prepare(
    `INSERT INTO policy_checks (id, client_id, practice, title, expiring_json, renewal_json, findings_json, risk_score, critical_count, warning_count, status, reviewer_notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', '', ?)`
  );

  const seedPresets = SAMPLE_CHECK_PRESETS.filter((p) =>
    ["pc-homeowners", "commercial-gl", "life-takaful-my"].includes(p.id)
  );
  seedPresets.forEach((preset, idx) => {
    const exp = parsePolicyText(preset.expiringText, preset.practice).policy;
    const ren = parsePolicyText(preset.renewalText, preset.practice).policy;
    const diff = comparePolicies(exp, ren, "Meridian Shield Insurance Agency");
    insertCheck.run(
      `chk-seed-${idx + 1}`,
      clientByPractice[preset.practice],
      preset.practice,
      preset.title,
      JSON.stringify(exp),
      JSON.stringify(ren),
      JSON.stringify(diff.findings),
      diff.riskScore,
      diff.criticalCount,
      diff.warningCount,
      now
    );
  });

  // 5. Pre-seeded Renewal Quote Comparisons (P&C + APAC Takaful)
  const pcQuotes: QuoteOption[] = [
    {
      id: "q-pc-travelers",
      carrier: "Travelers (Incumbent Renewal)",
      planName: "HO-3 Standard Renewal",
      annualPremium: 3140,
      currency: "USD",
      deductibleSummary: "$2,500 AOP / 2% ($9,600) Wind & Hail",
      coverages: [
        { code: "dwelling", label: "Dwelling (Coverage A)", limit: 480000, limitDisplay: "$480,000", deductible: 2500 },
        { code: "personal_property", label: "Personal Property (Coverage C)", limit: 288000, limitDisplay: "$288,000", deductible: 2500 },
        { code: "liability", label: "Personal Liability (Coverage E)", limit: 300000, limitDisplay: "$300,000", deductible: 0 },
        { code: "wind_hail", label: "Wind / Hail Coverage", limit: 480000, limitDisplay: "$480,000", deductible: 9600, deductibleDisplay: "$9,600 (2%)" },
      ],
      endorsements: [
        { code: "ext_rc", name: "Extended Replacement Cost (125%)", included: true },
        { code: "jewelry", name: "Scheduled Jewelry Rider ($15,000)", included: true },
      ],
      highlights: ["No new inspection required", "Dropped Water Backup & raised Wind deductible"],
    },
    {
      id: "q-pc-safeco",
      carrier: "Safeco Insurance",
      planName: "Premier Homeowners Package",
      annualPremium: 2690,
      currency: "USD",
      deductibleSummary: "$1,000 AOP / $2,500 Wind & Hail",
      coverages: [
        { code: "dwelling", label: "Dwelling (Coverage A)", limit: 500000, limitDisplay: "$500,000", deductible: 1000 },
        { code: "personal_property", label: "Personal Property (Coverage C)", limit: 350000, limitDisplay: "$350,000", deductible: 1000 },
        { code: "liability", label: "Personal Liability (Coverage E)", limit: 500000, limitDisplay: "$500,000", deductible: 0 },
        { code: "wind_hail", label: "Wind / Hail Coverage", limit: 500000, limitDisplay: "$500,000", deductible: 2500 },
      ],
      endorsements: [
        { code: "water_backup", name: "Water Backup & Sump Overflow ($25,000)", included: true },
        { code: "ext_rc", name: "Extended Replacement Cost (125%)", included: true },
        { code: "jewelry", name: "Scheduled Jewelry Rider ($15,000)", included: true },
        { code: "equip_breakdown", name: "Home Systems / Equipment Breakdown", included: true },
      ],
      highlights: ["Saves $450/yr vs renewal", "Keeps $500k liability & Water Backup intact"],
    },
    {
      id: "q-pc-chubb",
      carrier: "Chubb Masterpiece",
      planName: "Masterpiece Deluxe",
      annualPremium: 3420,
      currency: "USD",
      deductibleSummary: "$1,000 All-Peril Flat",
      coverages: [
        { code: "dwelling", label: "Dwelling (Coverage A)", limit: 525000, limitDisplay: "$525,000", deductible: 1000 },
        { code: "personal_property", label: "Personal Property (Coverage C)", limit: 375000, limitDisplay: "$375,000", deductible: 1000 },
        { code: "liability", label: "Personal Liability (Coverage E)", limit: 1000000, limitDisplay: "$1,000,000", deductible: 0 },
        { code: "wind_hail", label: "Wind / Hail Coverage", limit: 525000, limitDisplay: "$525,000", deductible: 1000 },
      ],
      endorsements: [
        { code: "water_backup", name: "Water Backup & Sump Overflow ($25,000)", included: true },
        { code: "ext_rc", name: "Extended Replacement Cost (125%)", included: true },
        { code: "jewelry", name: "Scheduled Jewelry Rider ($15,000)", included: true },
      ],
      highlights: ["Guaranteed replacement cost", "$1,000 flat wind/hail deductible"],
    },
  ];

  const takafulQuotes: QuoteOption[] = [
    {
      id: "q-my-prubsn",
      carrier: "Prudential BSN Takaful (Repriced)",
      planName: "PruBSN AnugerahPlus Co-Pay",
      annualPremium: 5480,
      currency: "MYR",
      deductibleSummary: "RM 500 Deductible + 10% Co-Payment",
      coverages: [
        { code: "annual_limit", label: "Annual Hospital & Surgical Limit", limit: 1000000, limitDisplay: "MYR 1,000,000", deductible: 500, coPaymentPercent: 10 },
        { code: "room_board", label: "Room & Board Daily Limit", limit: 250, limitDisplay: "MYR 250" },
        { code: "ci", label: "Critical Illness Lump Sum (36 Illnesses)", limit: 250000, limitDisplay: "MYR 250,000" },
        { code: "hibah", label: "Death & TPD Hibah Benefit", limit: 500000, limitDisplay: "MYR 500,000" },
      ],
      endorsements: [{ code: "waiver", name: "Waiver of Contribution on Critical Illness", included: true }],
      highlights: ["Repriced renewal adds 10% co-payment & drops Cancer Rider"],
    },
    {
      id: "q-my-aia",
      carrier: "AIA Public Takaful",
      planName: "A-Life Ikhtiar + A-Plus Health",
      annualPremium: 4890,
      currency: "MYR",
      deductibleSummary: "RM 0 Deductible / 0% Co-Payment (Full Cashless)",
      coverages: [
        { code: "annual_limit", label: "Annual Hospital & Surgical Limit", limit: 2000000, limitDisplay: "MYR 2,000,000", deductible: 0, coPaymentPercent: 0 },
        { code: "room_board", label: "Room & Board Daily Limit", limit: 350, limitDisplay: "MYR 350" },
        { code: "ci", label: "Critical Illness Lump Sum (36 Illnesses)", limit: 250000, limitDisplay: "MYR 250,000" },
        { code: "hibah", label: "Death & TPD Hibah Benefit", limit: 500000, limitDisplay: "MYR 500,000" },
      ],
      endorsements: [
        { code: "cancer", name: "Outpatient Cancer & Dialysis Rider (As Charged)", included: true },
        { code: "waiver", name: "Waiver of Contribution on Critical Illness", included: true },
        { code: "booster", name: "Annual Limit Booster (+10% No-Claim)", included: true },
      ],
      highlights: ["Saves RM 590/yr vs repricing", "Upgrades Annual Limit to RM 2M with 0% co-pay"],
    },
    {
      id: "q-my-ge",
      carrier: "Great Eastern Takaful",
      planName: "i-Great MediMax Family",
      annualPremium: 4620,
      currency: "MYR",
      deductibleSummary: "RM 300 Deductible / 0% Co-Payment",
      coverages: [
        { code: "annual_limit", label: "Annual Hospital & Surgical Limit", limit: 1500000, limitDisplay: "MYR 1,500,000", deductible: 300, coPaymentPercent: 0 },
        { code: "room_board", label: "Room & Board Daily Limit", limit: 300, limitDisplay: "MYR 300" },
        { code: "ci", label: "Critical Illness Lump Sum (36 Illnesses)", limit: 250000, limitDisplay: "MYR 250,000" },
        { code: "hibah", label: "Death & TPD Hibah Benefit", limit: 500000, limitDisplay: "MYR 500,000" },
      ],
      endorsements: [
        { code: "cancer", name: "Outpatient Cancer & Dialysis Rider (As Charged)", included: true },
        { code: "waiver", name: "Waiver of Contribution on Critical Illness", included: true },
      ],
      highlights: ["Lowest premium while keeping Outpatient Cancer Rider"],
    },
  ];

  const insertQuoteComp = db.prepare(
    `INSERT INTO quote_comparisons (id, client_id, practice, title, currency, expiring_json, quotes_json, recommended_quote_id, agent_note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insertQuoteComp.run(
    "qc-seed-pc",
    "cli-pc-chen",
    "pc",
    "Sarah & David Chen — 2026 Homeowners Renewal Market Comparison",
    "USD",
    JSON.stringify(pcExp),
    JSON.stringify(pcQuotes),
    "q-pc-safeco",
    "Safeco saves you $450/year compared to your Travelers renewal while restoring your $500,000 liability limit, keeping Water Backup coverage, and avoiding the $9,600 percentage wind/hail deductible.",
    now
  );

  insertQuoteComp.run(
    "qc-seed-takaful",
    "cli-takaful-ahmad",
    "life_takaful",
    "Ahmad Faris — 2026 Medical & Takaful Annual Policy Review",
    "MYR",
    JSON.stringify(takafulExp),
    JSON.stringify(takafulQuotes),
    "q-my-aia",
    "AIA Public Takaful avoids the new 10% hospital co-payment, keeps your Outpatient Cancer Rider as-charged, and increases your annual limit to RM 2,000,000 for RM 590/yr less than your repriced renewal.",
    now
  );

  // 6. Pre-seeded COI Requests (1 Compliant Auto-Pass, 1 Blocked E&O Risk)
  const apexPolicies = [apexGlPolicy, apexAutoPolicy];

  const passReqLimits = { glEachOccurrence: 1000000, glGeneralAggregate: 2000000, autoCombinedSingleLimit: 1000000 };
  const passReqWordings = {
    additionalInsured: true,
    primaryAndNonContributory: true,
    waiverOfSubrogation: false,
    noticeOfCancellation30Days: false,
  };
  const passEval = evaluateCoiRequest(
    {
      clientName: "Apex Mechanical Contractors LLC",
      holderName: "Turner Construction Company",
      projectDescription: "HVAC Retrofit — Downtown Medical Pavilion Phase 2",
      requiredLimits: passReqLimits,
      requestedWordings: passReqWordings,
      referenceDate: "2026-11-26",
    },
    apexPolicies,
    "Meridian Shield Insurance Agency"
  );

  const blockedReqLimits = { glEachOccurrence: 2000000, glGeneralAggregate: 2000000 };
  const blockedReqWordings = {
    additionalInsured: true,
    primaryAndNonContributory: true,
    waiverOfSubrogation: true,
    noticeOfCancellation30Days: true,
  };
  const blockedEval = evaluateCoiRequest(
    {
      clientName: "Apex Mechanical Contractors LLC",
      holderName: "Metro General Contractors Inc.",
      projectDescription: "Airport Concourse B Mechanical Subcontract #MC-409",
      requiredLimits: blockedReqLimits,
      requestedWordings: blockedReqWordings,
      referenceDate: "2026-11-26",
    },
    apexPolicies,
    "Meridian Shield Insurance Agency"
  );

  const insertCoi = db.prepare(
    `INSERT INTO coi_requests (id, client_id, holder_name, holder_address, holder_email, project_description, required_limits_json, requested_wordings_json, compliance_result_json, compliance_status, workflow_status, certificate_number, issued_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insertCoi.run(
    "coi-seed-pass",
    "cli-comm-apex",
    "Turner Construction Company",
    "250 West St, Suite 300, Columbus, OH 43215",
    "compliance@turner.example",
    "HVAC Retrofit — Downtown Medical Pavilion Phase 2",
    JSON.stringify(passReqLimits),
    JSON.stringify(passReqWordings),
    JSON.stringify(passEval),
    passEval.overallStatus,
    "pending",
    null,
    null,
    now
  );

  insertCoi.run(
    "coi-seed-blocked",
    "cli-comm-apex",
    "Metro General Contractors Inc.",
    "880 Airport Logistics Way, Columbus, OH 43219",
    "subcontracts@metrogc.example",
    "Airport Concourse B Mechanical Subcontract #MC-409",
    JSON.stringify(blockedReqLimits),
    JSON.stringify(blockedReqWordings),
    JSON.stringify(blockedEval),
    blockedEval.overallStatus,
    "pending",
    null,
    null,
    now
  );

  // 7. Initial Audit Logs
  const insertAudit = db.prepare(
    `INSERT INTO audit_logs (id, entity_type, entity_id, action, actor, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  insertAudit.run(
    "aud-seed-1",
    "policy_check",
    "chk-seed-1",
    "EO_SCAN_COMPLETED",
    "CoverCheck Engine",
    "Flagged critical Wind/Hail deductible hike ($1,000 -> 2% / $9,600) & dropped Water Backup endorsement on Sarah & David Chen renewal.",
    now
  );
  insertAudit.run(
    "aud-seed-2",
    "coi_request",
    "coi-seed-blocked",
    "EO_COMPLIANCE_BLOCKED",
    "CoverCheck COI Gate",
    "Blocked ACORD 25 issuance for Metro General Contractors: requested $2M Each Occurrence + Waiver of Subrogation + 30-Day Notice not on active policy.",
    now
  );
  insertAudit.run(
    "aud-seed-3",
    "quote_comparison",
    "qc-seed-takaful",
    "CLIENT_PACK_CREATED",
    "Alex Rivera, CIC",
    "Prepared 3-carrier MYR Medical & Takaful comparison pack for Ahmad Faris bin Razak.",
    now
  );
}
