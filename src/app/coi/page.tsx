"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileCheck2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  Download,
  ExternalLink,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { CoiRequestRecord } from "@/lib/types";

interface CommercialClientSummary {
  id: string;
  slug: string;
  name: string;
  policies: Array<{ policyNumber: string; carrier: string; lineOfBusiness: string; expiryDate: string }>;
}

export default function CoiDeskPage() {
  const [requests, setRequests] = useState<CoiRequestRecord[]>([]);
  const [clients, setClients] = useState<CommercialClientSummary[]>([]);
  const [selected, setSelected] = useState<CoiRequestRecord | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadCoiData = async (keepId?: string) => {
    const res = await fetch("/api/coi");
    const data = (await res.json()) as {
      requests: CoiRequestRecord[];
      commercialClients: CommercialClientSummary[];
    };
    setRequests(data.requests);
    setClients(data.commercialClients);
    const pick = (keepId ? data.requests.find((r) => r.id === keepId) : null) || data.requests[0] || null;
    setSelected(pick);
  };

  useEffect(() => {
    loadCoiData();
  }, []);

  const copyPortalLink = (slug: string) => {
    const url = `${window.location.origin}/portal/coi/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleIssueCoi = async (id: string) => {
    setBusy(true);
    try {
      const res = await fetch(`/api/coi/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflowStatus: "issued" }),
      });
      if (res.ok) {
        await loadCoiData(id);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRejectCoi = async (id: string) => {
    setBusy(true);
    try {
      await fetch(`/api/coi/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workflowStatus: "rejected" }),
      });
      await loadCoiData(id);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Self-Serve COI Request &amp; Compliance Desk
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Every commercial COI request is checked against active policy limits and endorsements before ACORD 25 issuance.
          </p>
        </div>
      </div>

      {/* Commercial Client Self-Serve Portal Links */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-4">
        {clients.map((c) => (
          <div key={c.id} className="flex flex-wrap items-center justify-between gap-4 w-full">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Client Self-Serve Portal Link
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {c.name}{" "}
                <span className="font-normal text-slate-500">
                  ({c.policies.length} active policies on file)
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => copyPortalLink(c.slug)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedLink ? "Link Copied!" : "Copy Portal Link"}
              </button>
              <Link
                href={`/portal/coi/${c.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs font-semibold text-white"
              >
                Open Client Portal <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </div>

      {/* Main Split: Request Queue + Compliance Gate Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Queue */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden h-fit">
          <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900 flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-slate-600" />
            Incoming COI Requests ({requests.length})
          </div>
          <div className="divide-y divide-slate-100">
            {requests.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setSelected(r)}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  selected?.id === r.id ? "bg-emerald-50/70 border-l-4 border-l-emerald-600" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-sm text-slate-900 truncate">{r.holderName}</span>
                  {r.complianceStatus === "pass" ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                      AUTO-PASS
                    </span>
                  ) : r.complianceStatus === "warning" ? (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 shrink-0">
                      WARNING
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 shrink-0">
                      BLOCKED
                    </span>
                  )}
                </div>
                <div className="text-xs text-slate-500 mt-1 truncate">{r.clientName}</div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 mt-1.5">
                  <span className="capitalize font-medium text-slate-600">Status: {r.workflowStatus}</span>
                  <span>{r.certificateNumber || "Unissued"}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Inspector */}
        <div className="lg:col-span-8 space-y-5">
          {!selected ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
              Select a COI request to inspect compliance checks.
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-lg font-bold text-slate-900">{selected.holderName}</h2>
                      {selected.workflowStatus === "issued" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-xs font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5" /> Issued ({selected.certificateNumber})
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">{selected.holderAddress}</p>
                    <p className="text-xs text-slate-700 mt-1">
                      <span className="font-semibold">Insured:</span> {selected.clientName} &bull;{" "}
                      <span className="font-semibold">Project:</span> {selected.projectDescription}
                    </p>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {selected.workflowStatus === "issued" ? (
                      <a
                        href={`/api/coi/${selected.id}/pdf`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                      >
                        <Download className="w-4 h-4" />
                        Download ACORD 25 PDF
                      </a>
                    ) : selected.complianceStatus !== "blocked" ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleIssueCoi(selected.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        Approve &amp; Issue ACORD 25
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRejectCoi(selected.id)}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        Hold / Request Endorsement
                      </button>
                    )}
                  </div>
                </div>

                {/* Rule-by-rule Compliance Table */}
                <div className="space-y-2.5 pt-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Automated E&amp;O Policy Compliance Gate ({selected.complianceResult.checks.length} checks)
                  </h3>
                  {selected.complianceResult.checks.map((chk, idx) => (
                    <div
                      key={idx}
                      className={`rounded-lg border p-3.5 flex items-start gap-3 ${
                        chk.status === "pass"
                          ? "bg-emerald-50/50 border-emerald-200"
                          : chk.status === "warning"
                            ? "bg-amber-50/50 border-amber-200"
                            : "bg-rose-50/60 border-rose-200"
                      }`}
                    >
                      {chk.status === "pass" ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : chk.status === "warning" ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-xs text-slate-900">{chk.rule}</span>
                          <span className="text-[11px] text-slate-600">
                            Requested: <strong>{chk.requested}</strong> &bull; Policy: <strong>{chk.actual}</strong>
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 mt-1">{chk.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Blocked? Show Auto-Drafted Carrier Endorsement Email */}
              {selected.complianceResult.carrierEndorsementEmail && (
                <div className="bg-white rounded-xl border border-rose-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-700">
                      <Mail className="w-4 h-4" />
                      <h3 className="font-semibold text-sm">Auto-Drafted Carrier Endorsement Request</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(selected.complianceResult.carrierEndorsementEmail || "");
                        setCopiedEmail(true);
                        setTimeout(() => setCopiedEmail(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                    >
                      {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedEmail ? "Copied!" : "Copy Carrier Email"}
                    </button>
                  </div>
                  <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                    {selected.complianceResult.carrierEndorsementEmail}
                  </pre>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
