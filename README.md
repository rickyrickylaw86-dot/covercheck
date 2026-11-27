# CoverCheck — The E&O-Safe Admin Desk for Insurance Agents

CoverCheck eliminates the three most boring, repetitive, high-E&O-risk daily workflows for insurance agents across **Independent P&C**, **Commercial Lines**, and **Life, Medical & Takaful (APAC)**:

1. **Policy & Renewal Checker (`/checker`)**: Compare expiring declarations (or bound quote) against the issued renewal PDF/text to catch silent coverage drops, deductible/co-payment hikes, dropped endorsements/riders, coverage gaps, and insured name typos—with a one-click carrier correction email and E&O sign-off trail.
2. **Renewal Quote Comparison & Client Pack (`/quotes`)**: Side-by-side multi-carrier comparison matrix against expiring terms, coverage-gap callouts, Email & WhatsApp client summaries, and downloadable branded PDF packs (`pdf-lib`).
3. **Self-Serve COI Request & Compliance Desk (`/coi` & `/portal/coi/[slug]`)**: Commercial clients request Certificates of Insurance through a shareable portal; CoverCheck verifies active policy dates, limits, and special wording (*Additional Insured*, *Primary & Non-Contributory*, *Waiver of Subrogation*, *30-Day Cancellation Notice*) before issuing an ACORD 25-style PDF.

## Quick Start

```powershell
$env:PATH = "C:\Program Files\nodejs;" + $env:PATH
npm install
npm test
npm run dev
```

Open `http://localhost:3000`. CoverCheck uses Node's built-in `node:sqlite` (`data/covercheck.db`) and runs 100% offline in **Deterministic Local Mode** with pre-seeded multi-persona demo data. Optional OpenAI/Gemini extraction can be enabled in `/settings` or `.env.local`.
