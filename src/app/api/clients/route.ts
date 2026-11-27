import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, listClients, logAudit } from "@/lib/db";
import { slugify } from "@/lib/format";
import { CurrencyCode, NormalizedPolicy, PracticeFilter, PracticeType } from "@/lib/types";

export async function GET(req: NextRequest) {
  const practice = (req.nextUrl.searchParams.get("practice") || "all") as PracticeFilter;
  const clients = listClients(practice);
  return NextResponse.json({ clients });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      name: string;
      email: string;
      phone?: string;
      address?: string;
      practice: PracticeType;
      currency?: CurrencyCode;
      initialPolicy?: {
        carrier: string;
        policyNumber: string;
        lineOfBusiness: string;
        effectiveDate: string;
        expiryDate: string;
        annualPremium: number;
        primaryLimitLabel?: string;
        primaryLimitAmount?: number;
        aggregateLimitAmount?: number;
        endorsements?: string[];
      };
    };

    if (!body.name?.trim() || !body.email?.trim()) {
      return NextResponse.json({ error: "Client name and email are required." }, { status: 400 });
    }

    const db = getDb();
    const now = new Date().toISOString();
    const id = `cli-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    let baseSlug = slugify(body.name);
    if (!baseSlug) baseSlug = `client-${Date.now()}`;

    // Ensure slug uniqueness
    const existingSlug = db.prepare(`SELECT id FROM clients WHERE slug = ?`).get(baseSlug);
    const slug = existingSlug ? `${baseSlug}-${Math.random().toString(36).slice(2, 5)}` : baseSlug;

    const practice: PracticeType = body.practice || "pc";
    const currency: CurrencyCode = body.currency || (practice === "life_takaful" ? "MYR" : "USD");

    db.prepare(
      `INSERT INTO clients (id, slug, name, email, phone, address, practice, currency, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      slug,
      body.name.trim(),
      body.email.trim(),
      (body.phone || "").trim(),
      (body.address || "").trim(),
      practice,
      currency,
      now
    );

    if (body.initialPolicy && body.initialPolicy.carrier && body.initialPolicy.policyNumber) {
      const p = body.initialPolicy;
      const coverages = [];
      if (practice === "commercial") {
        coverages.push({
          code: "each_occurrence",
          label: p.primaryLimitLabel || "Each Occurrence Limit",
          limit: Number(p.primaryLimitAmount) || 1000000,
          limitDisplay: `$${(Number(p.primaryLimitAmount) || 1000000).toLocaleString("en-US")}`,
          deductible: 1000,
          deductibleDisplay: "$1,000",
        });
        if (p.aggregateLimitAmount) {
          coverages.push({
            code: "general_aggregate",
            label: "General Aggregate Limit",
            limit: Number(p.aggregateLimitAmount),
            limitDisplay: `$${Number(p.aggregateLimitAmount).toLocaleString("en-US")}`,
            deductible: 1000,
            deductibleDisplay: "$1,000",
          });
        }
      } else {
        const amt = Number(p.primaryLimitAmount) || 500000;
        coverages.push({
          code: "primary_limit",
          label:
            p.primaryLimitLabel ||
            (practice === "life_takaful" ? "Annual Hospital & Surgical Limit" : "Dwelling / Primary Liability Limit"),
          limit: amt,
          limitDisplay: `${currency} ${amt.toLocaleString("en-US")}`,
          deductible: practice === "life_takaful" ? 0 : 1000,
        });
      }

      const structured: NormalizedPolicy = {
        insuredName: body.name.trim(),
        insuredAddress: (body.address || "").trim(),
        policyNumber: p.policyNumber.trim(),
        carrier: p.carrier.trim(),
        practice,
        lineOfBusiness: p.lineOfBusiness.trim() || "Primary Policy",
        effectiveDate: p.effectiveDate || now.slice(0, 10),
        expiryDate: p.expiryDate || `${new Date().getFullYear() + 1}-${now.slice(5, 10)}`,
        currency,
        annualPremium: Number(p.annualPremium) || 0,
        coverages,
        endorsements: (p.endorsements || []).map((name, i) => ({
          code: `end_${i + 1}`,
          name,
          included: true,
        })),
        exclusions: [],
      };

      const polId = `pol-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      db.prepare(
        `INSERT INTO policies (id, client_id, policy_number, carrier, line_of_business, effective_date, expiry_date, annual_premium, status, structured_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)`
      ).run(
        polId,
        id,
        structured.policyNumber,
        structured.carrier,
        structured.lineOfBusiness,
        structured.effectiveDate,
        structured.expiryDate,
        structured.annualPremium,
        JSON.stringify(structured),
        now
      );
    }

    const settings = getAgencySettings();
    logAudit(
      "settings",
      id,
      "CLIENT_ONBOARDED",
      settings.agentName,
      `Onboarded ${body.name.trim()} (${practice}) with self-serve portal /portal/coi/${slug}`
    );

    return NextResponse.json({ id, slug, portalPath: `/portal/coi/${slug}` });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to onboard client" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Client id required" }, { status: 400 });
  const db = getDb();
  db.prepare(`DELETE FROM clients WHERE id = ?`).run(id);
  return NextResponse.json({ ok: true });
}
