import { CurrencyCode, PracticeType, QuoteOption } from "./types";

export interface SampleCheckPreset {
  id: string;
  label: string;
  carrier: string;
  practice: PracticeType;
  title: string;
  description: string;
  expiringText: string;
  renewalText: string;
}

export const SAMPLE_CHECK_PRESETS: SampleCheckPreset[] = [
  {
    id: "pc-homeowners",
    label: "Travelers HO-3 Home (US)",
    carrier: "Travelers",
    practice: "pc",
    title: "Sarah & David Chen — Travelers HO-3 Renewal Check",
    description:
      "Silent Wind/Hail deductible jump from $1,000 to 2% ($9,600), dropped Water Backup endorsement, and insured name typo.",
    expiringText: `POLICY DECLARATIONS - EXPIRING
Insured Name: Sarah Chen & David Chen
Insured Address: 418 Maple Ridge Dr, Austin, TX 78704
Policy Number: HO3-8849201-04
Carrier: Travelers Personal Insurance
Line of Business: Homeowners HO-3
Effective Date: 2025-12-01
Expiry Date: 2026-12-01
Currency: USD
Annual Premium: $2,480

COVERAGES:
Dwelling (Coverage A): $480,000 | Deductible: $1,000
Other Structures (Coverage B): $48,000 | Deductible: $1,000
Personal Property (Coverage C): $336,000 | Deductible: $1,000
Personal Liability (Coverage E): $500,000 | Deductible: $0
Wind / Hail Coverage: $480,000 | Deductible: $1,000

ENDORSEMENTS:
- Water Backup & Sump Overflow ($25,000)
- Extended Replacement Cost (125%)
- Scheduled Jewelry Rider ($15,000)

EXCLUSIONS:
- Flood & Surface Water
- Earth Movement`,
    renewalText: `POLICY DECLARATIONS - RENEWAL OFFER
Insured Name: Sara Chen & David Chen
Insured Address: 418 Maple Ridge Dr, Austin, TX 78704
Policy Number: HO3-8849201-05
Carrier: Travelers Personal Insurance
Line of Business: Homeowners HO-3
Effective Date: 2026-12-01
Expiry Date: 2027-12-01
Currency: USD
Annual Premium: $3,140

COVERAGES:
Dwelling (Coverage A): $480,000 | Deductible: $2,500
Other Structures (Coverage B): $48,000 | Deductible: $2,500
Personal Property (Coverage C): $288,000 | Deductible: $2,500
Personal Liability (Coverage E): $300,000 | Deductible: $0
Wind / Hail Coverage: $480,000 | Deductible: $9,600 (2%)

ENDORSEMENTS:
- Extended Replacement Cost (125%)
- Scheduled Jewelry Rider ($15,000)

EXCLUSIONS:
- Flood & Surface Water
- Earth Movement
- Cosmetic Roof Damage Exclusion`,
  },
  {
    id: "pc-progressive-auto",
    label: "Progressive Auto + Umbrella (US)",
    carrier: "Progressive",
    practice: "pc",
    title: "Marcus Vance — Progressive Auto Renewal Check",
    description:
      "Bodily Injury liability silently dropped below Umbrella underlying requirement ($250k -> $100k) and Rental Reimbursement removed.",
    expiringText: `PERSONAL AUTO DECLARATIONS - EXPIRING
Insured Name: Marcus Vance
Insured Address: 742 Oakwood Terrace, Denver, CO 80206
Policy Number: PA-7731902-02
Carrier: Progressive Direct Insurance Co.
Line of Business: Personal Auto (2 Vehicles)
Effective Date: 2026-06-01
Expiry Date: 2026-12-01
Currency: USD
Annual Premium: $2,190

COVERAGES:
Bodily Injury Liability (Per Person): $250,000 | Deductible: $0
Property Damage Liability: $100,000 | Deductible: $0
Uninsured / Underinsured Motorist: $250,000 | Deductible: $0
Comprehensive & Collision: $55,000 | Deductible: $500

ENDORSEMENTS:
- Rental Reimbursement ($50/day up to $1,500)
- Roadside Assistance & Towing
- Full Glass Zero-Deductible Waiver

EXCLUSIONS:
- Commercial Rideshare Delivery`,
    renewalText: `PERSONAL AUTO DECLARATIONS - RENEWAL
Insured Name: Marcus Vance
Insured Address: 742 Oakwood Terrace, Denver, CO 80206
Policy Number: PA-7731902-03
Carrier: Progressive Direct Insurance Co.
Line of Business: Personal Auto (2 Vehicles)
Effective Date: 2026-12-01
Expiry Date: 2027-06-01
Currency: USD
Annual Premium: $2,640

COVERAGES:
Bodily Injury Liability (Per Person): $100,000 | Deductible: $0
Property Damage Liability: $50,000 | Deductible: $0
Uninsured / Underinsured Motorist: $100,000 | Deductible: $0
Comprehensive & Collision: $55,000 | Deductible: $1,000

ENDORSEMENTS:
- Roadside Assistance & Towing

EXCLUSIONS:
- Commercial Rideshare Delivery
- Named Driver Exclusion (Permissive Use Cap)`,
  },
  {
    id: "commercial-gl",
    label: "Hartford Commercial GL (US)",
    carrier: "Hartford",
    practice: "commercial",
    title: "Apex Mechanical Contractors — Hartford GL Renewal Check",
    description:
      "2-day coverage gap, Per Occurrence limit dropped, and Blanket Waiver of Subrogation silently removed.",
    expiringText: `COMMERCIAL GENERAL LIABILITY DECLARATIONS
Insured Name: Apex Mechanical Contractors LLC
Insured Address: 1200 Industrial Pkwy, Suite 210, Columbus, OH 43228
Policy Number: CGL-901124-25
Carrier: Hartford Fire Insurance Co.
Line of Business: Commercial General Liability
Effective Date: 2025-12-15
Expiry Date: 2026-12-15
Currency: USD
Annual Premium: $14,200

COVERAGES:
Each Occurrence Limit: $1,000,000 | Deductible: $1,000
General Aggregate Limit: $2,000,000 | Deductible: $1,000
Products-Completed Operations Aggregate: $2,000,000 | Deductible: $1,000
Damage to Rented Premises: $300,000 | Deductible: $0

ENDORSEMENTS:
- Additional Insured - Blanket (CG 20 10 / CG 20 37)
- Primary and Non-Contributory (CG 20 01)
- Waiver of Subrogation - Blanket (CG 24 04)

EXCLUSIONS:
- Asbestos & Silica
- Cyber / Data Breach`,
    renewalText: `COMMERCIAL GENERAL LIABILITY DECLARATIONS - RENEWAL
Insured Name: Apex Mechanical Contractors LLC
Insured Address: 1200 Industrial Pkwy, Suite 210, Columbus, OH 43228
Policy Number: CGL-901124-26
Carrier: Hartford Fire Insurance Co.
Line of Business: Commercial General Liability
Effective Date: 2026-12-17
Expiry Date: 2027-12-17
Currency: USD
Annual Premium: $16,850

COVERAGES:
Each Occurrence Limit: $500,000 | Deductible: $2,500
General Aggregate Limit: $1,000,000 | Deductible: $2,500
Products-Completed Operations Aggregate: $1,000,000 | Deductible: $2,500
Damage to Rented Premises: $100,000 | Deductible: $0

ENDORSEMENTS:
- Additional Insured - Blanket (CG 20 10 / CG 20 37)
- Primary and Non-Contributory (CG 20 01)

EXCLUSIONS:
- Asbestos & Silica
- Cyber / Data Breach
- Residential Construction Exclusion`,
  },
  {
    id: "commercial-chubb-cyber",
    label: "Chubb Property & Cyber (US)",
    carrier: "Chubb",
    practice: "commercial",
    title: "Northstar Logistics — Chubb Property & Cyber Renewal",
    description:
      "Cyber Extortion/Ransomware sub-limit cut from $1M to $250k, Business Income dropped, and deductible quadrupled.",
    expiringText: `COMMERCIAL PACKAGE & CYBER DECLARATIONS - EXPIRING
Insured Name: Northstar Cold-Chain Logistics Inc.
Insured Address: 8800 Freightliner Way, Indianapolis, IN 46241
Policy Number: CPP-559102-25
Carrier: Chubb Federal Insurance Co.
Line of Business: Commercial Property & Cyber Liability
Effective Date: 2025-12-01
Expiry Date: 2026-12-01
Currency: USD
Annual Premium: $28,400

COVERAGES:
Building & Warehouse Property: $4,500,000 | Deductible: $5,000
Business Income & Extra Expense: $1,500,000 | Deductible: $0
Cyber & Ransomware Liability: $1,000,000 | Deductible: $10,000
Equipment Breakdown / Spoilage: $500,000 | Deductible: $2,500

ENDORSEMENTS:
- Social Engineering & Funds Transfer Fraud ($250,000)
- Ordinance or Law Coverage (A/B/C)
- Dependent Business Interruption

EXCLUSIONS:
- War & Nuclear Hazard`,
    renewalText: `COMMERCIAL PACKAGE & CYBER DECLARATIONS - RENEWAL
Insured Name: Northstar Cold-Chain Logistics Inc.
Insured Address: 8800 Freightliner Way, Indianapolis, IN 46241
Policy Number: CPP-559102-26
Carrier: Chubb Federal Insurance Co.
Line of Business: Commercial Property & Cyber Liability
Effective Date: 2026-12-01
Expiry Date: 2027-12-01
Currency: USD
Annual Premium: $33,900

COVERAGES:
Building & Warehouse Property: $4,500,000 | Deductible: $25,000
Business Income & Extra Expense: $750,000 | Deductible: $0
Cyber & Ransomware Liability: $250,000 | Deductible: $25,000
Equipment Breakdown / Spoilage: $500,000 | Deductible: $5,000

ENDORSEMENTS:
- Ordinance or Law Coverage (A/B/C)

EXCLUSIONS:
- War & Nuclear Hazard
- Unpatched MFA / Legacy Server Cyber Exclusion`,
  },
  {
    id: "life-takaful-my",
    label: "PruBSN Takaful Medical (MYR)",
    carrier: "Prudential BSN Takaful",
    practice: "life_takaful",
    title: "Ahmad Faris bin Razak — PruBSN Medical & Takaful Review",
    description:
      "Renewal silently adds 10% co-payment, cuts annual medical limit from RM 1.5M to RM 1.0M, and drops Outpatient Cancer Rider.",
    expiringText: `TAKAFUL / MEDICAL CERTIFICATE SCHEDULE - EXPIRING
Insured Name: Ahmad Faris bin Razak
Insured Address: No. 18 Jalan Setia Impian, 40170 Shah Alam, Selangor
Policy Number: TKM-2021-884120
Carrier: Prudential BSN Takaful Berhad
Line of Business: Family Medical & Critical Illness Takaful
Effective Date: 2025-12-01
Expiry Date: 2026-12-01
Currency: MYR
Annual Premium: MYR 4,320

COVERAGES:
Annual Hospital & Surgical Limit: MYR 1,500,000 | Deductible: MYR 0
Room & Board Daily Limit: MYR 300 | Deductible: MYR 0
Critical Illness Lump Sum (36 Illnesses): MYR 250,000 | Deductible: MYR 0
Death & TPD Hibah Benefit: MYR 500,000 | Deductible: MYR 0

ENDORSEMENTS:
- Outpatient Cancer & Dialysis Rider (As Charged)
- Waiver of Contribution on Critical Illness
- Annual Limit Booster (+10% No-Claim)

EXCLUSIONS:
- Pre-existing Conditions (First 12 Months)
- Cosmetic & Elective Surgery`,
    renewalText: `TAKAFUL / MEDICAL CERTIFICATE SCHEDULE - RENEWAL REPRICING
Insured Name: Ahmad Faris bin Razak
Insured Address: No. 18 Jalan Setia Impian, 40170 Shah Alam, Selangor
Policy Number: TKM-2021-884120-R26
Carrier: Prudential BSN Takaful Berhad
Line of Business: Family Medical & Critical Illness Takaful
Effective Date: 2026-12-01
Expiry Date: 2027-12-01
Currency: MYR
Annual Premium: MYR 5,480

COVERAGES:
Annual Hospital & Surgical Limit: MYR 1,000,000 | Deductible: MYR 500 | Co-Payment: 10%
Room & Board Daily Limit: MYR 250 | Deductible: MYR 0
Critical Illness Lump Sum (36 Illnesses): MYR 250,000 | Deductible: MYR 0
Death & TPD Hibah Benefit: MYR 500,000 | Deductible: MYR 0

ENDORSEMENTS:
- Waiver of Contribution on Critical Illness

EXCLUSIONS:
- Pre-existing Conditions (First 12 Months)
- Cosmetic & Elective Surgery
- Non-Panel Hospital Surcharge (20%)`,
  },
  {
    id: "life-aia-sg",
    label: "AIA SG Shield & CI (SGD)",
    carrier: "AIA Singapore",
    practice: "life_takaful",
    title: "Wei Ling Tan — AIA Singapore Integrated Shield Renewal",
    description:
      "Annual medical limit reduced from S$2M to S$1.2M, 5% co-pay increased to 10%, and Early-Stage Critical Illness Rider dropped.",
    expiringText: `INTEGRATED SHIELD & CI POLICY SCHEDULE - EXPIRING
Insured Name: Wei Ling Tan
Insured Address: 15 Bishan Street 11, #12-08, Singapore 579814
Policy Number: SG-HSG-992104
Carrier: AIA Singapore Private Limited
Line of Business: Integrated Shield Plan (Private Hospital) + CI
Effective Date: 2025-12-01
Expiry Date: 2026-12-01
Currency: SGD
Annual Premium: SGD 3,240

COVERAGES:
Annual Hospital & Surgical Limit: SGD 2,000,000 | Deductible: SGD 0 | Co-Payment: 5%
Pre & Post Hospitalisation Window: SGD 150,000 | Deductible: SGD 0
Critical Illness Benefit: SGD 300,000 | Deductible: SGD 0
Death & TPD Protection: SGD 500,000 | Deductible: SGD 0

ENDORSEMENTS:
- Private Hospital Panel Cashless Rider
- Early-Stage Critical Illness Multi-Pay Rider
- Outpatient Cancer Drug List (CDL) Booster

EXCLUSIONS:
- Experimental Non-CDL Treatments`,
    renewalText: `INTEGRATED SHIELD & CI POLICY SCHEDULE - RENEWAL
Insured Name: Wei Ling Tan
Insured Address: 15 Bishan Street 11, #12-08, Singapore 579814
Policy Number: SG-HSG-992104-R26
Carrier: AIA Singapore Private Limited
Line of Business: Integrated Shield Plan (Private Hospital) + CI
Effective Date: 2026-12-01
Expiry Date: 2027-12-01
Currency: SGD
Annual Premium: SGD 3,980

COVERAGES:
Annual Hospital & Surgical Limit: SGD 1,200,000 | Deductible: SGD 3,500 | Co-Payment: 10%
Pre & Post Hospitalisation Window: SGD 100,000 | Deductible: SGD 0
Critical Illness Benefit: SGD 300,000 | Deductible: SGD 0
Death & TPD Protection: SGD 500,000 | Deductible: SGD 0

ENDORSEMENTS:
- Private Hospital Panel Cashless Rider

EXCLUSIONS:
- Experimental Non-CDL Treatments
- Non-Panel Private Specialist Co-Insurance (25%)`,
  },
];

export interface CarrierQuoteTemplate {
  id: string;
  label: string;
  practice: PracticeType;
  currency: CurrencyCode;
  option: Omit<QuoteOption, "id" | "coverages" | "endorsements">;
}

export const CARRIER_QUOTE_TEMPLATES: CarrierQuoteTemplate[] = [
  {
    id: "tpl-safeco",
    label: "Safeco Premier HO-3 (USD)",
    practice: "pc",
    currency: "USD",
    option: {
      carrier: "Safeco Insurance",
      planName: "Premier Homeowners Package",
      annualPremium: 2690,
      currency: "USD",
      deductibleSummary: "$1,000 AOP / $2,500 Wind & Hail",
      highlights: ["Water Backup included", "Home Systems Breakdown included"],
    },
  },
  {
    id: "tpl-liberty",
    label: "Liberty Mutual Safeguard (USD)",
    practice: "pc",
    currency: "USD",
    option: {
      carrier: "Liberty Mutual",
      planName: "HomeProtector Plus",
      annualPremium: 2840,
      currency: "USD",
      deductibleSummary: "$1,000 Flat All-Peril",
      highlights: ["Inflation protection guard", "Multi-policy bundle discount"],
    },
  },
  {
    id: "tpl-chubb-comm",
    label: "Chubb Commercial Package (USD)",
    practice: "commercial",
    currency: "USD",
    option: {
      carrier: "Chubb Commercial",
      planName: "Customarq Commercial Package",
      annualPremium: 15400,
      currency: "USD",
      deductibleSummary: "$1,000 GL / $2,500 Property",
      highlights: ["Blanket AI + Primary & Non-Contributory + Waiver of Subrogation"],
    },
  },
  {
    id: "tpl-zurich-comm",
    label: "Zurich Contractors GL+Fleet (USD)",
    practice: "commercial",
    currency: "USD",
    option: {
      carrier: "Zurich North America",
      planName: "Contractors Advantage GL",
      annualPremium: 13950,
      currency: "USD",
      deductibleSummary: "$2,500 GL Deductible",
      highlights: ["Includes 30-Day Notice of Cancellation endorsement"],
    },
  },
  {
    id: "tpl-aia-my",
    label: "AIA Public Takaful (MYR)",
    practice: "life_takaful",
    currency: "MYR",
    option: {
      carrier: "AIA Public Takaful",
      planName: "A-Life Ikhtiar + A-Plus Health",
      annualPremium: 4890,
      currency: "MYR",
      deductibleSummary: "RM 0 Deductible / 0% Co-Payment",
      highlights: ["Full cashless hospital admission", "As-charged Outpatient Cancer Rider"],
    },
  },
  {
    id: "tpl-etiqa-my",
    label: "Etiqa Family Takaful (MYR)",
    practice: "life_takaful",
    currency: "MYR",
    option: {
      carrier: "Etiqa Family Takaful",
      planName: "Mawaddah Medic Plus",
      annualPremium: 4540,
      currency: "MYR",
      deductibleSummary: "RM 300 Deductible / 0% Co-Payment",
      highlights: ["Competitive family contribution", "No lifetime limit"],
    },
  },
  {
    id: "tpl-ge-sg",
    label: "Great Eastern SupremeHealth (SGD)",
    practice: "life_takaful",
    currency: "SGD",
    option: {
      carrier: "Great Eastern Singapore",
      planName: "SupremeHealth P Plus + TotalCare",
      annualPremium: 3420,
      currency: "SGD",
      deductibleSummary: "5% Co-Pay (Capped at S$3,000/yr)",
      highlights: ["Private hospital panel cashless", "5x CDL cancer drug booster"],
    },
  },
];
