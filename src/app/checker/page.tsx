"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldAlert,
  Upload,
  Sparkles,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Info,
  Mail,
  FileText,
} from "lucide-react";
import { usePractice } from "@/components/PracticeContext";
import { SAMPLE_CHECK_PRESETS } from "@/lib/sample-docs";
import { PolicyCheckRecord, PracticeType } from "@/lib/types";
import { generateCarrierCorrectionEmail } from "@/lib/eo-diff-engine";
import { formatCurrency, practiceBadgeClass, practiceLabel } from "@/lib/format";

export default function PolicyCheckerPage() {
  const { practice } = usePractice();
  const [checks, setChecks] = useState<PolicyCheckRecord[]>([]);
  const [selected, setSelected] = useState<PolicyCheckRecord | null>(null);

  // New check form state
  const [title, setTitle] = useState("");
  const [formPractice, setFormPractice] = useState<PracticeType>("pc");
  const [expiringText, setExpiringText] = useState(SAMPLE_CHECK_PRESETS[0].expiringText);
  const [renewalText, setRenewalText] = useState(SAMPLE_CHECK_PRESETS[0].renewalText);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState("");
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [reviewerNotes, setReviewerNotes] = useState("");
  const [savingSignoff, setSavingSignoff] = useState(false);

  const loadChecks = async (selectId?: string) => {
    const res = await fetch(`/api/checks?practice=${practice}`);
    const data = (await res.json()) as { checks: PolicyCheckRecord[] };
    setChecks(data.checks);
    if (selectId) {
      const match = data.checks.find((c) => c.id === selectId);
      if (match) {
        setSelected(match);
        setReviewerNotes(match.reviewerNotes || "");
        return;
      }
    }
    if (data.checks.length > 0) {
      setSelected(data.checks[0]);
      setReviewerNotes(data.checks[0].reviewerNotes || "");
    } else {
      setSelected(null);
    }
  };

  useEffect(() => {
    const urlId = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") || undefined : undefined;
    loadChecks(urlId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practice]);

  const handleLoadPreset = (presetId: string) => {
    const preset = SAMPLE_CHECK_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setTitle(preset.title);
    setFormPractice(preset.practice);
    setExpiringText(preset.expiringText);
    setRenewalText(preset.renewalText);
    setError("");
  };

  const handleFileUpload = async (file: File, target: "expiring" | "renewal") => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("practice", formPractice);
    const res = await fetch("/api/parse", { method: "POST", body: fd });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not read file");
      return;
    }
    const text = data.policy?.rawText || "";
    if (target === "expiring") setExpiringText(text);
    else setRenewalText(text);
  };

  const handleRunCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    setError("");
    try {
      const res = await fetch("/api/checks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title || undefined,
          practice: formPractice,
          expiringText,
          renewalText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to run check");
        return;
      }
      await loadChecks(data.id);
    } finally {
      setRunning(false);
    }
  };

  const handleUpdateStatus = async (status: "carrier_emailed" | "resolved") => {
    if (!selected) return;
    setSavingSignoff(true);
    try {
      await fetch(`/api/checks/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          reviewerNotes,
          signOff: status === "resolved",
        }),
      });
      await loadChecks(selected.id);
    } finally {
      setSavingSignoff(false);
    }
  };

  const carrierEmail = selected
    ? generateCarrierCorrectionEmail(selected.expiring, selected.renewal, selected.findings)
    : "";

  const copyCarrierEmail = () => {
    navigator.clipboard.writeText(carrierEmail);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Policy &amp; Renewal Checker</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Compare expiring declarations (or bound quote) against the issued renewal PDF/text to catch silent E&amp;O traps in seconds.
        </p>
      </div>

      {/* Input / Run New Check Panel */}
      <form onSubmit={handleRunCheck} className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">Load Persona Sample:</span>
            {SAMPLE_CHECK_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleLoadPreset(p.id)}
                className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <select
              value={formPractice}
              onChange={(e) => setFormPractice(e.target.value as PracticeType)}
              className="text-xs border border-slate-300 rounded-lg px-2.5 py-1.5 bg-white text-slate-700"
            >
              <option value="pc">Independent P&amp;C</option>
              <option value="commercial">Commercial Lines</option>
              <option value="life_takaful">Life, Medical &amp; Takaful</option>
            </select>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Optional check title..."
              className="text-xs border border-slate-300 rounded-lg px-3 py-1.5 w-52"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Expiring Policy Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                1. Expiring Policy / Bound Quote
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium cursor-pointer hover:underline">
                <Upload className="w-3.5 h-3.5" />
                Upload PDF/TXT
                <input
                  type="file"
                  accept=".pdf,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "expiring");
                  }}
                />
              </label>
            </div>
            <textarea
              value={expiringText}
              onChange={(e) => setExpiringText(e.target.value)}
              rows={8}
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Renewal Policy Box */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                2. Renewal / Newly Issued Policy
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs text-emerald-700 font-medium cursor-pointer hover:underline">
                <Upload className="w-3.5 h-3.5" />
                Upload PDF/TXT
                <input
                  type="file"
                  accept=".pdf,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f, "renewal");
                  }}
                />
              </label>
            </div>
            <textarea
              value={renewalText}
              onChange={(e) => setRenewalText(e.target.value)}
              rows={8}
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        {error && <div className="text-xs text-rose-600 font-medium">{error}</div>}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={running}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {running ? "Scanning Policy Terms..." : "Run E&O Policy Check"}
          </button>
        </div>
      </form>

      {/* Results Area: Saved Checks List + Detailed Diff Report */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Saved Audits */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-slate-200 overflow-hidden h-fit">
          <div className="px-4 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900">
            Recent Policy Checks ({checks.length})
          </div>
          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {checks.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setSelected(c);
                  setReviewerNotes(c.reviewerNotes || "");
                }}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  selected?.id === c.id ? "bg-emerald-50/70 border-l-4 border-l-emerald-600" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-sm text-slate-900 truncate">{c.title}</span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      c.riskScore >= 50
                        ? "bg-rose-100 text-rose-700"
                        : c.riskScore >= 20
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    Risk {c.riskScore}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1.5">
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${practiceBadgeClass(c.practice)}`}>
                    {practiceLabel(c.practice)}
                  </span>
                  <span className="text-[11px] text-slate-500 capitalize">{c.status.replace("_", " ")}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Findings Report */}
        <div className="lg:col-span-8 space-y-5">
          {!selected ? (
            <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
              Select a policy check or run a new scan above.
            </div>
          ) : (
            <>
              {/* Summary Header Card */}
              <div className="bg-white rounded-xl border border-slate-200 p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold text-slate-900">{selected.title}</h2>
                      {selected.status === "resolved" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Signed Off
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {selected.expiring.carrier} (#{selected.expiring.policyNumber}) &rarr;{" "}
                      {selected.renewal.carrier} (#{selected.renewal.policyNumber})
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-slate-500">Annual Premium</div>
                    <div className="text-sm font-bold text-slate-900">
                      {formatCurrency(selected.expiring.annualPremium, selected.expiring.currency)} &rarr;{" "}
                      {formatCurrency(selected.renewal.annualPremium, selected.renewal.currency)}
                    </div>
                  </div>
                </div>

                {/* Findings List */}
                <div className="mt-5 space-y-3">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Discrepancies &amp; E&amp;O Findings ({selected.findings.length})
                  </h3>
                  {selected.findings.map((f) => (
                    <div
                      key={f.id}
                      className={`rounded-lg border p-4 ${
                        f.severity === "CRITICAL"
                          ? "bg-rose-50/60 border-rose-200"
                          : f.severity === "WARNING"
                            ? "bg-amber-50/60 border-amber-200"
                            : "bg-slate-50 border-slate-200"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          {f.severity === "CRITICAL" ? (
                            <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                          ) : f.severity === "WARNING" ? (
                            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          ) : (
                            <Info className="w-4 h-4 text-slate-500 shrink-0" />
                          )}
                          <span className="font-semibold text-sm text-slate-900">{f.title}</span>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                            f.severity === "CRITICAL"
                              ? "bg-rose-600 text-white"
                              : f.severity === "WARNING"
                                ? "bg-amber-500 text-white"
                                : "bg-slate-200 text-slate-700"
                          }`}
                        >
                          {f.severity}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3 text-xs">
                        <div className="bg-white/80 rounded px-3 py-2 border border-slate-200/70">
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Expiring</span>
                          <span className="font-medium text-slate-800">{f.expiringValue}</span>
                        </div>
                        <div className="bg-white/80 rounded px-3 py-2 border border-slate-200/70">
                          <span className="text-slate-400 block text-[10px] uppercase font-semibold">Renewal</span>
                          <span className="font-semibold text-slate-900">{f.renewalValue}</span>
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 mt-2.5">
                        <span className="font-semibold">E&amp;O Impact:</span> {f.eoImpact}
                      </p>
                      <p className="text-xs text-slate-600 mt-1">
                        <span className="font-semibold">Recommended Action:</span> {f.recommendation}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Carrier Correction Email */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-600" />
                    <h3 className="font-semibold text-sm text-slate-900">Ready-to-Send Carrier Correction Email</h3>
                  </div>
                  <button
                    type="button"
                    onClick={copyCarrierEmail}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                  >
                    {copiedEmail ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedEmail ? "Copied!" : "Copy Email"}
                  </button>
                </div>
                <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed">
                  {carrierEmail}
                </pre>
              </div>

              {/* E&O Sign-off Box */}
              <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-emerald-600" />
                  <h3 className="font-semibold text-sm text-slate-900">E&amp;O Defensibility Sign-Off</h3>
                </div>
                <textarea
                  value={reviewerNotes}
                  onChange={(e) => setReviewerNotes(e.target.value)}
                  rows={2}
                  placeholder="Document underwriter ticket #, client written consent, or resolution notes..."
                  className="w-full rounded-lg border border-slate-300 p-2.5 text-xs text-slate-800"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-slate-500">
                    {selected.signedOffBy
                      ? `Signed off by ${selected.signedOffBy} on ${new Date(selected.signedOffAt || "").toLocaleString()}`
                      : "Not yet signed off."}
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={savingSignoff}
                      onClick={() => handleUpdateStatus("carrier_emailed")}
                      className="px-3.5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold cursor-pointer"
                    >
                      Mark Carrier Emailed
                    </button>
                    <button
                      type="button"
                      disabled={savingSignoff}
                      onClick={() => handleUpdateStatus("resolved")}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      Complete E&amp;O Sign-Off
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
