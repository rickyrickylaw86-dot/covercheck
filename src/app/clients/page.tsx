"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  ExternalLink,
  Copy,
  Check,
  ShieldCheck,
  Trash2,
  Sparkles,
} from "lucide-react";
import { usePractice } from "@/components/PracticeContext";
import { CurrencyCode, NormalizedPolicy, PracticeType } from "@/lib/types";
import { formatCurrency, practiceBadgeClass, practiceLabel } from "@/lib/format";

interface ClientRecord {
  id: string;
  slug: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  practice: PracticeType;
  currency: CurrencyCode;
  createdAt: string;
  policies: NormalizedPolicy[];
}

const COMMERCIAL_ENDORSEMENTS = [
  "Additional Insured - Blanket (CG 20 10 / CG 20 37)",
  "Primary and Non-Contributory (CG 20 01)",
  "Waiver of Subrogation - Blanket (CG 24 04)",
  "30-Day Notice of Cancellation Endorsement",
];

export default function ClientsOnboardingPage() {
  const { practice } = usePractice();
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Onboarding form state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [formPractice, setFormPractice] = useState<PracticeType>("commercial");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");

  // Initial policy fields
  const [carrier, setCarrier] = useState("");
  const [policyNumber, setPolicyNumber] = useState("");
  const [lineOfBusiness, setLineOfBusiness] = useState("Commercial General Liability");
  const [effectiveDate, setEffectiveDate] = useState("2026-11-01");
  const [expiryDate, setExpiryDate] = useState("2027-11-01");
  const [annualPremium, setAnnualPremium] = useState("12500");
  const [primaryLimitAmount, setPrimaryLimitAmount] = useState("1000000");
  const [aggregateLimitAmount, setAggregateLimitAmount] = useState("2000000");
  const [selectedEndorsements, setSelectedEndorsements] = useState<string[]>([
    COMMERCIAL_ENDORSEMENTS[0],
    COMMERCIAL_ENDORSEMENTS[1],
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const loadClients = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients?practice=${practice}`);
      const data = (await res.json()) as { clients: ClientRecord[] };
      setClients(data.clients);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClients();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practice]);

  const fillQuickDemo = (preset: PracticeType) => {
    setFormPractice(preset);
    setSuccessMsg("");
    setErrorMsg("");
    if (preset === "commercial") {
      setName("Summit Electrical Services LLC");
      setEmail("dispatch@summitelectrical.example");
      setPhone("+1 (512) 555-0177");
      setAddress("940 Burnet Rd, Suite 150, Austin, TX 78757");
      setCurrency("USD");
      setCarrier("Zurich North America");
      setPolicyNumber("CGL-2026-88310");
      setLineOfBusiness("Commercial General Liability");
      setAnnualPremium("13800");
      setPrimaryLimitAmount("1000000");
      setAggregateLimitAmount("2000000");
      setSelectedEndorsements([COMMERCIAL_ENDORSEMENTS[0], COMMERCIAL_ENDORSEMENTS[1], COMMERCIAL_ENDORSEMENTS[2]]);
    } else if (preset === "pc") {
      setName("Elena & Carlos Morales");
      setEmail("elena.morales@example.com");
      setPhone("+1 (303) 555-0129");
      setAddress("2210 Cherry Creek Dr, Denver, CO 80209");
      setCurrency("USD");
      setCarrier("Safeco Insurance");
      setPolicyNumber("HO3-552901-01");
      setLineOfBusiness("Homeowners HO-3");
      setAnnualPremium("2750");
      setPrimaryLimitAmount("550000");
      setAggregateLimitAmount("");
      setSelectedEndorsements(["Water Backup & Sump Overflow ($25,000)", "Extended Replacement Cost (125%)"]);
    } else {
      setName("Nurul Huda binti Ismail");
      setEmail("nurul.huda@example.my");
      setPhone("+60 19-882 4410");
      setAddress("No. 7 Jalan Damansara Perdana, 47820 Petaling Jaya");
      setCurrency("MYR");
      setCarrier("AIA Public Takaful");
      setPolicyNumber("AIA-MY-2026-44109");
      setLineOfBusiness("Family Medical & Critical Illness Takaful");
      setAnnualPremium("4950");
      setPrimaryLimitAmount("2000000");
      setAggregateLimitAmount("");
      setSelectedEndorsements(["Outpatient Cancer & Dialysis Rider (As Charged)", "Waiver of Contribution on Critical Illness"]);
    }
  };

  const toggleEndorsement = (end: string) => {
    setSelectedEndorsements((prev) =>
      prev.includes(end) ? prev.filter((e) => e !== end) : [...prev, end]
    );
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await fetch("/api/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          phone,
          address,
          practice: formPractice,
          currency,
          initialPolicy:
            carrier && policyNumber
              ? {
                  carrier,
                  policyNumber,
                  lineOfBusiness,
                  effectiveDate,
                  expiryDate,
                  annualPremium: Number(annualPremium) || 0,
                  primaryLimitAmount: Number(primaryLimitAmount) || 0,
                  aggregateLimitAmount: Number(aggregateLimitAmount) || 0,
                  endorsements: selectedEndorsements,
                }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to onboard client");
        return;
      }
      setSuccessMsg(`Onboarded "${name}"! Self-serve COI portal ready at ${data.portalPath}`);
      setName("");
      setEmail("");
      setPhone("");
      setAddress("");
      setCarrier("");
      setPolicyNumber("");
      await loadClients();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/clients?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    await loadClients();
  };

  const copyPortal = (slug: string) => {
    const url = `${window.location.origin}/portal/coi/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Clients &amp; Custom Onboarding</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Onboard new P&amp;C, Commercial, or APAC Medical/Takaful clients with their active policy schedule and instantly generate a live self-serve COI portal.
        </p>
      </div>

      {/* Onboarding Form */}
      <form onSubmit={handleOnboard} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <UserPlus className="w-4 h-4 text-emerald-600" />
            Onboard New Client &amp; Active Policy
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 font-medium">Quick-Fill Demo:</span>
            <button
              type="button"
              onClick={() => fillQuickDemo("commercial")}
              className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold cursor-pointer"
            >
              Commercial Contractor
            </button>
            <button
              type="button"
              onClick={() => fillQuickDemo("pc")}
              className="px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold cursor-pointer"
            >
              P&amp;C Household
            </button>
            <button
              type="button"
              onClick={() => fillQuickDemo("life_takaful")}
              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold cursor-pointer"
            >
              MYR Medical / Takaful
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Client / Business Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summit Electrical Services LLC"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Client Email *</label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="client@company.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone / WhatsApp</label>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (512) 555-0100"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Mailing Address</label>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street, City, State / Postcode"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Practice</label>
              <select
                value={formPractice}
                onChange={(e) => {
                  const next = e.target.value as PracticeType;
                  setFormPractice(next);
                  if (next === "life_takaful") setCurrency("MYR");
                  else setCurrency("USD");
                }}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
              >
                <option value="commercial">Commercial</option>
                <option value="pc">P&amp;C</option>
                <option value="life_takaful">Life / Takaful</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
              >
                <option value="USD">USD ($)</option>
                <option value="MYR">MYR (RM)</option>
                <option value="SGD">SGD (S$)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Active Policy Attachment */}
        <div className="pt-4 border-t border-slate-200 space-y-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Attach Active Policy (Powers COI Compliance Gate &amp; Renewal Baselines)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Carrier</label>
              <input
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                placeholder="e.g. Zurich / Travelers / AIA"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Policy / Cert #</label>
              <input
                value={policyNumber}
                onChange={(e) => setPolicyNumber(e.target.value)}
                placeholder="CGL-2026-001"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Line of Business</label>
              <input
                value={lineOfBusiness}
                onChange={(e) => setLineOfBusiness(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Annual Premium ({currency})</label>
              <input
                type="number"
                value={annualPremium}
                onChange={(e) => setAnnualPremium(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Effective Date</label>
              <input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Expiry Date</label>
              <input
                type="date"
                value={expiryDate}
                onChange={(e) => setExpiryDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                {formPractice === "commercial" ? "GL Each Occurrence Limit" : "Primary Coverage Limit"}
              </label>
              <input
                type="number"
                value={primaryLimitAmount}
                onChange={(e) => setPrimaryLimitAmount(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            {formPractice === "commercial" && (
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">GL General Aggregate</label>
                <input
                  type="number"
                  value={aggregateLimitAmount}
                  onChange={(e) => setAggregateLimitAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
            )}
          </div>

          {formPractice === "commercial" && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-600">Endorsements Attached on Policy (Verified by COI Gate)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                {COMMERCIAL_ENDORSEMENTS.map((end) => (
                  <label key={end} className="flex items-center gap-2 p-2 rounded-lg border border-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedEndorsements.includes(end)}
                      onChange={() => toggleEndorsement(end)}
                    />
                    <span>{end}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        {errorMsg && <div className="text-xs text-rose-600 font-semibold">{errorMsg}</div>}
        {successMsg && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            {successMsg}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {submitting ? "Onboarding Client..." : "Onboard Client & Activate Portal"}
          </button>
        </div>
      </form>

      {/* Client Roster */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <Users className="w-4 h-4 text-slate-600" />
            Active Clients ({clients.length})
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-slate-500">Loading clients...</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {clients.map((c) => (
              <div key={c.id} className="p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900">{c.name}</span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${practiceBadgeClass(c.practice)}`}>
                      {practiceLabel(c.practice)}
                    </span>
                    <span className="text-xs text-slate-400">{c.currency}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {c.email} {c.phone ? `• ${c.phone}` : ""} {c.address ? `• ${c.address}` : ""}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {c.policies.map((p, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 text-[11px] bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md"
                      >
                        <strong>{p.carrier}</strong> ({p.policyNumber}) &bull;{" "}
                        {formatCurrency(p.annualPremium, p.currency)}/yr
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {c.practice === "commercial" && (
                    <>
                      <button
                        type="button"
                        onClick={() => copyPortal(c.slug)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
                      >
                        {copiedSlug === c.slug ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        {copiedSlug === c.slug ? "Copied!" : "Copy COI Link"}
                      </button>
                      <Link
                        href={`/portal/coi/${c.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                      >
                        COI Portal <ExternalLink className="w-3 h-3" />
                      </Link>
                    </>
                  )}
                  {!c.id.startsWith("cli-pc-") && !c.id.startsWith("cli-comm-") && !c.id.startsWith("cli-takaful-") && (
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete client"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
