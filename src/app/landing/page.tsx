"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ShieldCheck,
  ShieldAlert,
  FileSpreadsheet,
  FileCheck2,
  ArrowRight,
  CheckCircle2,
  Calculator,
  Clock,
  Sparkles,
  Building2,
} from "lucide-react";

export default function LandingPage() {
  // Interactive ROI calculator state
  const [renewalsPerMonth, setRenewalsPerMonth] = useState(45);
  const [coisPerMonth, setCoisPerMonth] = useState(35);
  const [hourlyRate, setHourlyRate] = useState(45);

  // Pilot signup form state
  const [agencyName, setAgencyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [email, setEmail] = useState("");
  const [practice, setPractice] = useState("Independent P&C");
  const [teamSize, setTeamSize] = useState("2-5 producers");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // 30 mins saved per renewal check/pack + 15 mins saved per COI
  const hoursSavedMonth = Math.round(((renewalsPerMonth * 30 + coisPerMonth * 15) / 60) * 10) / 10;
  const monthlyValueSaved = Math.round(hoursSavedMonth * hourlyRate);
  const roiMultiple = Math.max(1, Math.round((monthlyValueSaved / 149) * 10) / 10);

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agencyName, contactName, email, practice, teamSize, notes }),
      });
      if (res.ok) {
        setSubmitted(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-slate-950 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight">CoverCheck</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <a href="#workflows" className="hover:text-slate-900">Workflows</a>
            <a href="#roi" className="hover:text-slate-900">ROI Calculator</a>
            <a href="#pricing" className="hover:text-slate-900">Pricing</a>
            <Link href="/demo-kit" className="hover:text-slate-900">Demo Kit</Link>
          </nav>
          <div className="flex items-center gap-2.5">
            <Link
              href="/"
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors"
            >
              Launch Live Demo
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="bg-slate-950 text-white py-20 px-6">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Built for Independent P&amp;C, Commercial Brokers &amp; APAC Life/Takaful Agencies
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
            Stop Losing Hours—and E&amp;O Lawsuits—to Renewal PDFs &amp; COI Requests.
          </h1>
          <p className="text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
            CoverCheck catches silent limit drops, percentage wind/hail deductibles, and missing endorsements in seconds,
            generates client-ready renewal packs, and blocks non-compliant ACORD 25 certificates before they leave your desk.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors"
            >
              Try Live Interactive App <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#pilot"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 transition-colors"
            >
              Request 14-Day Agency Pilot
            </a>
            <Link
              href="/portal/coi/apex-mechanical"
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-slate-300 hover:text-white text-sm font-medium"
            >
              Preview Client COI Portal &rarr;
            </Link>
          </div>

          {/* Real E&O Catches Proof Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-10 text-left">
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-xs font-bold text-rose-400 uppercase tracking-wider">Caught Automatically</div>
              <div className="text-sm font-semibold text-white mt-1">Wind/Hail Deductible: $1,000 &rarr; 2% ($9,600)</div>
              <div className="text-xs text-slate-400 mt-1">Flagged + carrier correction email drafted in 3 seconds.</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-xs font-bold text-amber-400 uppercase tracking-wider">Blocked Before Issuance</div>
              <div className="text-sm font-semibold text-white mt-1">Unendorsed Waiver of Subrogation COI</div>
              <div className="text-xs text-slate-400 mt-1">Prevented E&amp;O misrepresentation &amp; emailed underwriter for endorsement.</div>
            </div>
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-4">
              <div className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Sent in 60 Seconds</div>
              <div className="text-sm font-semibold text-white mt-1">3-Carrier PDF Pack + WhatsApp/Email Copy</div>
              <div className="text-xs text-slate-400 mt-1">Supports USD, MYR &amp; SGD with zero manual spreadsheet formatting.</div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Core Workflows */}
      <section id="workflows" className="py-20 px-6 max-w-6xl mx-auto space-y-12">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">
            Three Boring Daily Bottlenecks. One E&amp;O-Safe Desk.
          </h2>
          <p className="text-sm text-slate-500 mt-2">
            No rip-and-replace of your AMS. Drop in PDFs or share your client COI link and get hours back on day one.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="rounded-2xl border border-slate-200 p-6 space-y-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">1. Policy &amp; Renewal Checker</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Compare expiring declarations or bound quotes against newly issued renewal PDFs. Catches silent limit cuts,
              co-payment hikes, uninsured date gaps, dropped riders, and insured name typos—with timestamped E&amp;O sign-off.
            </p>
            <Link href="/checker" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
              Try Policy Checker <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 p-6 space-y-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">2. Renewal Quote Comparison Packs</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Turn 3–4 carrier quotes into a clean side-by-side matrix highlighting lowest cost, broadest coverage, and
              gaps vs. expiring. Export a branded PDF + plain-English Email or APAC WhatsApp message in one click.
            </p>
            <Link href="/quotes" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
              Try Quote Packs <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="rounded-2xl border border-slate-200 p-6 space-y-4 hover:shadow-md transition-shadow">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold">3. Self-Serve COI Compliance Desk</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Give commercial clients a 24/7 self-serve COI portal. Every request is verified against active policy limits
              and attached endorsements before you release an ACORD 25 PDF.
            </p>
            <Link href="/coi" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:underline">
              Try COI Desk <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive ROI Calculator */}
      <section id="roi" className="py-16 px-6 bg-slate-50 border-y border-slate-200">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <Calculator className="w-4 h-4" /> Agency ROI Calculator
            </div>
            <h2 className="text-3xl font-bold text-slate-900">See how many CSR &amp; producer hours you get back every month.</h2>

            <div className="space-y-4 pt-2">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Policies Renewed / Checked per Month</span>
                  <span className="text-slate-900 font-bold">{renewalsPerMonth} policies</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={250}
                  value={renewalsPerMonth}
                  onChange={(e) => setRenewalsPerMonth(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>COI Requests Processed per Month</span>
                  <span className="text-slate-900 font-bold">{coisPerMonth} COIs</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={200}
                  value={coisPerMonth}
                  onChange={(e) => setCoisPerMonth(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
                  <span>Loaded Staff Hourly Cost (CSR / Account Manager)</span>
                  <span className="text-slate-900 font-bold">${hourlyRate}/hr</span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={hourlyRate}
                  onChange={(e) => setHourlyRate(Number(e.target.value))}
                  className="w-full accent-emerald-600"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-950 text-white rounded-2xl p-7 space-y-5 shadow-lg">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              <Clock className="w-4 h-4" /> Estimated Monthly Impact
            </div>
            <div>
              <div className="text-xs text-slate-400">Admin Time Saved</div>
              <div className="text-4xl font-extrabold text-white mt-0.5">{hoursSavedMonth} hrs / mo</div>
            </div>
            <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800">
              <div>
                <div className="text-xs text-slate-400">Payroll Value Reclaimed</div>
                <div className="text-2xl font-bold text-emerald-400">${monthlyValueSaved.toLocaleString()}/mo</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Return on $149/mo Plan</div>
                <div className="text-2xl font-bold text-white">{roiMultiple}x ROI</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              Based on 30 min saved per renewal check/comparison pack and 15 min saved per COI compliance check—excluding prevented E&amp;O claims.
            </p>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="py-20 px-6 max-w-6xl mx-auto space-y-10">
        <div className="text-center max-w-xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Simple, Flat Agency Pricing</h2>
          <p className="text-sm text-slate-500 mt-2">
            Cheaper than a single hour of E&amp;O defense counsel or a part-time admin hire.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              name: "Solo Producer",
              price: "$49",
              desc: "For solo P&C or Life/Takaful agents handling annual reviews.",
              features: [
                "Up to 40 Policy & Renewal Checks / mo",
                "Unlimited Branded Quote PDF Packs",
                "Email & WhatsApp Client Summaries",
                "E&O Sign-Off Audit Trail",
              ],
              highlight: false,
            },
            {
              name: "Agency Desk",
              price: "$149",
              desc: "For growing independent agencies (up to 5 seats).",
              features: [
                "Unlimited Policy & Renewal E&O Checks",
                "Unlimited Self-Serve Client COI Portals",
                "Automated ACORD 25 Compliance Gate",
                "Carrier Correction & Endorsement Emails",
                "Custom Agency Branding on PDFs",
              ],
              highlight: true,
            },
            {
              name: "Commercial Brokerage",
              price: "$299",
              desc: "For high-volume commercial lines & multi-office brokerages.",
              features: [
                "Everything in Agency Desk (Unlimited Seats)",
                "Dedicated LLM PDF Extraction for Scanned Docs",
                "Custom Domain White-Label COI Portal",
                "Priority AMS / CSV Book Import Onboarding",
              ],
              highlight: false,
            },
          ].map((tier) => (
            <div
              key={tier.name}
              className={`rounded-2xl p-6 flex flex-col justify-between space-y-6 border ${
                tier.highlight
                  ? "bg-slate-950 text-white border-emerald-500 ring-2 ring-emerald-500/30"
                  : "bg-white text-slate-900 border-slate-200"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-lg">{tier.name}</span>
                  {tier.highlight && (
                    <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                      Most Popular
                    </span>
                  )}
                </div>
                <div>
                  <span className="text-4xl font-extrabold">{tier.price}</span>
                  <span className={`text-xs ${tier.highlight ? "text-slate-400" : "text-slate-500"}`}> / month</span>
                </div>
                <p className={`text-xs ${tier.highlight ? "text-slate-300" : "text-slate-500"}`}>{tier.desc}</p>
                <ul className="space-y-2.5 pt-2">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <a
                href="#pilot"
                className={`block text-center py-2.5 rounded-xl text-xs font-bold transition-colors ${
                  tier.highlight
                    ? "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                    : "bg-slate-900 hover:bg-slate-800 text-white"
                }`}
              >
                Start 14-Day Pilot
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Pilot Lead Capture Form */}
      <section id="pilot" className="py-20 px-6 bg-slate-50 border-t border-slate-200">
        <div className="max-w-2xl mx-auto bg-white rounded-2xl border border-slate-200 p-8 shadow-xs space-y-6">
          <div className="text-center space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 uppercase tracking-wider">
              <Building2 className="w-4 h-4" /> Founding Agency Pilot
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Test CoverCheck on Your Next 10 Renewals</h2>
            <p className="text-sm text-slate-500">
              Leave your details and we&apos;ll set up your branded workspace and self-serve COI portal link in 24 hours.
            </p>
          </div>

          {submitted ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="font-bold text-slate-900">Pilot Request Received!</div>
              <p className="text-xs text-slate-600">
                We logged <strong>{agencyName}</strong> into our onboarding queue. Meanwhile, explore the live interactive app below.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold"
              >
                Open Live Sandbox <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Agency / Brokerage Name *</label>
                  <input
                    required
                    value={agencyName}
                    onChange={(e) => setAgencyName(e.target.value)}
                    placeholder="e.g. Harborview Insurance Group"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
                  <input
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email *</label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jordan@agency.com"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Primary Practice</label>
                  <select
                    value={practice}
                    onChange={(e) => setPractice(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
                  >
                    <option>Independent P&amp;C</option>
                    <option>Commercial Lines</option>
                    <option>Life, Medical &amp; Takaful</option>
                    <option>Full-Service Agency</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Team Size</label>
                  <select
                    value={teamSize}
                    onChange={(e) => setTeamSize(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm bg-white"
                  >
                    <option>Solo Producer</option>
                    <option>2-5 producers</option>
                    <option>6-20 staff</option>
                    <option>20+ brokerage</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Biggest Boring Pain Point (Optional)</label>
                <input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Checking 60+ commercial renewals/mo or contractor COI requests..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors cursor-pointer"
              >
                {submitting ? "Submitting..." : "Request Free 14-Day Agency Pilot"}
              </button>
            </form>
          )}
        </div>
      </section>

      <footer className="py-8 px-6 text-center text-xs text-slate-400 border-t border-slate-200">
        &copy; {new Date().getFullYear()} CoverCheck &mdash; The E&amp;O-Safe Admin Desk for Insurance Agents.
      </footer>
    </div>
  );
}
