"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Presentation,
  Copy,
  Check,
  ExternalLink,
  PlayCircle,
  MessageSquare,
  HelpCircle,
  Users,
} from "lucide-react";

interface PilotLead {
  id: string;
  agencyName: string;
  contactName: string;
  email: string;
  practice: string;
  teamSize: string;
  notes: string;
  createdAt: string;
}

const OUTREACH_SCRIPTS = [
  {
    id: "pc-email",
    label: "US Independent P&C Owner (Cold Email)",
    text: `Subject: Quick question on renewal policy checking (E&O)

Hi [First Name],

Quick question — how much time does your team spend each week eyeballing renewal dec pages against expiring policies to catch silent wind/hail deductible jumps or dropped endorsements (like Water Backup)?

I built a lightweight tool called CoverCheck that compares expiring vs. renewal PDFs in 5 seconds, flags every limit drop / deductible hike / typo, drafts the carrier correction email, and turns carrier quotes into a clean client-ready PDF pack.

No AMS rip-and-replace required. Happy to send a 90-second video or run 2 of your real renewals through it for free — open to taking a quick look?

Best,
[Your Name]`,
  },
  {
    id: "comm-email",
    label: "Commercial Lines Broker / CSR (COI Pain)",
    text: `Subject: Stopping unsafe COI requests before they hit your CSRs

Hi [First Name],

Most commercial agencies I speak with get hammered by contractor COI requests asking for $2M limits or Waiver of Subrogation that aren't even on the active policy — creating huge E&O risk if a CSR misses it during a busy afternoon.

We built CoverCheck: each commercial client gets a 24/7 self-serve COI portal link. Requests are automatically checked against their active policies & endorsements:
- Compliant -> 1-click ACORD 25 PDF with audit log.
- Missing endorsement/limit -> Automatically BLOCKED + drafts the carrier endorsement request email.

Want to test it on one contractor account for 14 days? I can send a 90-second walkthrough.

Best,
[Your Name]`,
  },
  {
    id: "apac-wa",
    label: "APAC / MY / SG Life, Medical & Takaful Leader (WhatsApp)",
    text: `Hi [Name] 👋 Quick question — with medical card repricing & co-payment changes this year, how long does your team take to prepare annual policy review comparisons for clients?

I built CoverCheck specifically for agents:
1️⃣ Spots silent medical limit drops, 10% co-payment additions & dropped cancer riders in seconds.
2️⃣ Generates a clean side-by-side PDF comparison pack (MYR/SGD) + ready-to-send WhatsApp summary for clients.

Can I share a 90-sec demo link for you to try on 1 client review?`,
  },
];

const DEMO_STEPS = [
  {
    time: "0:00 – 0:25",
    title: "Hook: Catch a Silent E&O Trap in 5 Seconds",
    route: "/checker",
    action:
      "Open Policy Checker -> click 'Travelers HO-3 Home (US)' or 'PruBSN Takaful Medical (MYR)' -> click 'Run E&O Policy Check'. Point out the CRITICAL Wind/Hail $1,000 -> 2% ($9,600) jump (or 10% Co-Payment) and the auto-drafted Carrier Correction Email.",
  },
  {
    time: "0:25 – 0:50",
    title: "Show the E&O Gate Blocking an Unsafe COI",
    route: "/coi",
    action:
      "Open COI Compliance Desk -> click 'Metro General Contractors Inc.' (BLOCKED). Show how CoverCheck stops the CSR from issuing a fraudulent Waiver of Subrogation / $2M limit and drafts the carrier endorsement request. Then click 'Turner Construction' -> Approve & Download ACORD 25 PDF.",
  },
  {
    time: "0:50 – 1:15",
    title: "Show the 24/7 Client Self-Serve COI Portal",
    route: "/portal/coi/apex-mechanical",
    action:
      "Open the standalone client portal link. Show how a contractor requests a COI in 30 seconds without calling or emailing the agency.",
  },
  {
    time: "1:15 – 1:30",
    title: "Close with Branded Renewal Packs + Pricing",
    route: "/quotes",
    action:
      "Open Quote Comparison Packs -> toggle between Email and WhatsApp copy -> click 'Download Branded PDF Pack'. Ask: 'If this saved your CSRs 15+ hours a month and prevented 1 E&O claim, would $149/mo be a no-brainer?'",
  },
];

const OBJECTIONS = [
  {
    q: "We already use Applied Epic / AMS360 / HawkSoft / EZLynx.",
    a: "CoverCheck sits right alongside your AMS—zero migration. Your AMS stores records; CoverCheck does the boring line-by-line E&O checking, COI compliance gating, and client-facing PDF packs that legacy AMS tools don't automate.",
  },
  {
    q: "What about client data privacy / carrier PDF security?",
    a: "CoverCheck runs in Deterministic Local Mode by default (no policy data sent to third-party AI unless you opt in with your own key) and logs every E&O sign-off with timestamp and reviewer.",
  },
  {
    q: "Can my clients actually use the COI portal?",
    a: "Yes—no login or password needed for the contractor. You just paste their unique /portal/coi/<client> link in your email signature or welcome pack, and every submission hits your compliance gate.",
  },
];

export default function DemoKitPage() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [leads, setLeads] = useState<PilotLead[]>([]);

  useEffect(() => {
    fetch("/api/leads")
      .then((r) => r.json())
      .then((d: { leads: PilotLead[] }) => setLeads(d.leads || []));
  }, []);

  const copyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Founder Demo &amp; Validation Kit</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Everything you need to pitch insurance agencies, record a 90-second Loom, and track pilot signups from the landing page.
          </p>
        </div>
        <Link
          href="/landing"
          target="_blank"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold"
        >
          Open Public Landing Page <ExternalLink className="w-4 h-4" />
        </Link>
      </div>

      {/* 90-Second Demo Script */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <PlayCircle className="w-4 h-4 text-emerald-600" />
          90-Second Live Demo / Loom Script
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {DEMO_STEPS.map((s) => (
            <div key={s.time} className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  {s.time}
                </span>
                <Link
                  href={s.route}
                  target="_blank"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-emerald-700"
                >
                  Open {s.route} <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
              <div className="font-bold text-sm text-slate-900">{s.title}</div>
              <p className="text-xs text-slate-600 leading-relaxed">{s.action}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Cold Outreach Templates */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <MessageSquare className="w-4 h-4 text-sky-600" />
          Copy-Ready Outreach Scripts (P&amp;C, Commercial &amp; APAC Takaful)
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {OUTREACH_SCRIPTS.map((script) => (
            <div key={script.id} className="rounded-xl border border-slate-200 flex flex-col justify-between p-4 space-y-3">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-xs text-slate-900">{script.label}</span>
                  <button
                    type="button"
                    onClick={() => copyText(script.id, script.text)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-[11px] font-semibold text-slate-800 cursor-pointer shrink-0"
                  >
                    {copiedId === script.id ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                    {copiedId === script.id ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-[11px] text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-64 overflow-y-auto">
                  {script.text}
                </pre>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Objection Handling & Captured Pilot Leads */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center gap-2 font-semibold text-slate-900">
            <HelpCircle className="w-4 h-4 text-amber-600" />
            Objection Handling Playbook
          </div>
          <div className="space-y-3">
            {OBJECTIONS.map((o, i) => (
              <div key={i} className="rounded-lg bg-slate-50 border border-slate-200 p-3.5 space-y-1">
                <div className="text-xs font-bold text-slate-900">&ldquo;{o.q}&rdquo;</div>
                <p className="text-xs text-slate-600 leading-relaxed">{o.a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              <Users className="w-4 h-4 text-emerald-600" />
              Landing Page Pilot Leads ({leads.length})
            </div>
            <Presentation className="w-4 h-4 text-slate-400" />
          </div>
          {leads.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
              No pilot leads yet. Submit the form on{" "}
              <Link href="/landing#pilot" target="_blank" className="text-emerald-700 font-semibold underline">
                /landing#pilot
              </Link>{" "}
              to test lead capture.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {leads.map((lead) => (
                <div key={lead.id} className="py-3 space-y-0.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">{lead.agencyName}</span>
                    <span className="text-[11px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold">
                      {lead.practice}
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {lead.contactName} &bull; {lead.email} &bull; {lead.teamSize}
                  </div>
                  {lead.notes && <div className="text-xs text-slate-500 italic">&ldquo;{lead.notes}&rdquo;</div>}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
