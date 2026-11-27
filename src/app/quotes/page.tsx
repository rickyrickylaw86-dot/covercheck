"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Copy,
  Check,
  Mail,
  MessageCircle,
  Star,
  AlertTriangle,
  CheckCircle2,
  Plus,
} from "lucide-react";
import { usePractice } from "@/components/PracticeContext";
import { AgencySettings, QuoteComparisonRecord, QuoteOption } from "@/lib/types";
import { CARRIER_QUOTE_TEMPLATES } from "@/lib/sample-docs";
import { analyzeQuotes, generateClientSummary } from "@/lib/quote-compare";
import { formatCurrency, practiceBadgeClass, practiceLabel } from "@/lib/format";

export default function QuoteComparisonPage() {
  const { practice } = usePractice();
  const [comparisons, setComparisons] = useState<QuoteComparisonRecord[]>([]);
  const [selected, setSelected] = useState<QuoteComparisonRecord | null>(null);
  const [settings, setSettings] = useState<AgencySettings | null>(null);
  const [channel, setChannel] = useState<"email" | "whatsapp">("email");
  const [copied, setCopied] = useState(false);
  const [agentNote, setAgentNote] = useState("");
  const [saving, setSaving] = useState(false);

  // Add quote option inline form
  const [showAddQuote, setShowAddQuote] = useState(false);
  const [newCarrier, setNewCarrier] = useState("");
  const [newPlan, setNewPlan] = useState("");
  const [newPremium, setNewPremium] = useState("");
  const [newDeductible, setNewDeductible] = useState("");

  const loadData = async (selectId?: string) => {
    const [qRes, sRes] = await Promise.all([
      fetch(`/api/quotes?practice=${practice}`),
      fetch("/api/settings"),
    ]);
    const qData = (await qRes.json()) as { comparisons: QuoteComparisonRecord[] };
    const sData = (await sRes.json()) as { settings: AgencySettings };
    setComparisons(qData.comparisons);
    setSettings(sData.settings);

    const pick =
      (selectId ? qData.comparisons.find((c) => c.id === selectId) : null) ||
      qData.comparisons[0] ||
      null;
    setSelected(pick);
    setAgentNote(pick?.agentNote || "");
    if (pick?.practice === "life_takaful") setChannel("whatsapp");
    else setChannel("email");
  };

  useEffect(() => {
    const urlId =
      typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") || undefined : undefined;
    loadData(urlId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [practice]);

  const analysis = useMemo(() => {
    if (!selected) return [];
    return analyzeQuotes(selected.expiring, selected.quotes);
  }, [selected]);

  const clientCopy = useMemo(() => {
    if (!selected || !settings) return "";
    return generateClientSummary({
      clientName: selected.clientName || selected.expiring.insuredName,
      currency: selected.currency,
      expiring: selected.expiring,
      quotes: selected.quotes,
      analysis,
      recommendedQuoteId: selected.recommendedQuoteId,
      agentNote: agentNote || selected.agentNote,
      agencyName: settings.agencyName,
      agentName: settings.agentName,
      channel,
    });
  }, [selected, settings, analysis, agentNote, channel]);

  const handleRecommend = async (quoteId: string) => {
    if (!selected) return;
    setSaving(true);
    try {
      await fetch(`/api/quotes/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recommendedQuoteId: quoteId, agentNote }),
      });
      await loadData(selected.id);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNote = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await fetch(`/api/quotes/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentNote }),
      });
      await loadData(selected.id);
    } finally {
      setSaving(false);
    }
  };

  const handleAddQuoteOption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newCarrier || !newPremium) return;
    const newOpt: QuoteOption = {
      id: `q-${Date.now()}`,
      carrier: newCarrier,
      planName: newPlan || "Standard Renewal Option",
      annualPremium: Number(newPremium),
      currency: selected.currency,
      deductibleSummary: newDeductible || "Matches expiring deductibles",
      coverages: selected.expiring.coverages,
      endorsements: selected.expiring.endorsements,
      highlights: ["Added manually for side-by-side comparison"],
    };
    const nextQuotes = [...selected.quotes, newOpt];
    await fetch(`/api/quotes/${selected.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quotes: nextQuotes }),
    });
    setNewCarrier("");
    setNewPlan("");
    setNewPremium("");
    setNewDeductible("");
    setShowAddQuote(false);
    await loadData(selected.id);
  };

  const handleCopyMessage = () => {
    navigator.clipboard.writeText(clientCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Renewal Quote Comparison &amp; Client Packs
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Compare carrier options against expiring terms, spot coverage gaps, and export a branded PDF + Email/WhatsApp summary.
          </p>
        </div>
        {selected && (
          <a
            href={`/api/quotes/${selected.id}/pdf`}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            Download Branded PDF Pack
          </a>
        )}
      </div>

      {/* Selector Strip */}
      <div className="flex flex-wrap gap-2">
        {comparisons.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => {
              setSelected(c);
              setAgentNote(c.agentNote || "");
              setChannel(c.practice === "life_takaful" ? "whatsapp" : "email");
            }}
            className={`px-4 py-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
              selected?.id === c.id
                ? "bg-white border-emerald-500 ring-2 ring-emerald-500/20"
                : "bg-white border-slate-200 hover:bg-slate-50"
            }`}
          >
            <div className="text-sm font-semibold text-slate-900">{c.title}</div>
            <div className="flex items-center gap-2 mt-1">
              <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${practiceBadgeClass(c.practice)}`}>
                {practiceLabel(c.practice)}
              </span>
              <span className="text-xs text-slate-500">{c.quotes.length} carrier quotes</span>
            </div>
          </button>
        ))}
      </div>

      {!selected ? (
        <div className="bg-white rounded-xl border border-slate-200 p-8 text-center text-slate-500 text-sm">
          No quote comparisons found for this practice filter. Switch to All Practices to view seeded P&amp;C and Medical/Takaful packs.
        </div>
      ) : (
        <div className="space-y-6">
          {/* Expiring Baseline Banner */}
          <div className="bg-slate-900 text-white rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Expiring Policy Baseline
              </div>
              <div className="text-lg font-bold mt-0.5">
                {selected.expiring.carrier} &mdash; {selected.expiring.lineOfBusiness}
              </div>
              <div className="text-xs text-slate-300 mt-0.5">
                Policy #{selected.expiring.policyNumber} &bull; Renews {selected.expiring.expiryDate}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Current Annual Premium</div>
              <div className="text-2xl font-bold text-emerald-400">
                {formatCurrency(selected.expiring.annualPremium, selected.currency)}
                <span className="text-xs font-normal text-slate-300">/yr</span>
              </div>
            </div>
          </div>

          {/* Side-by-Side Matrix */}
          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-slate-600" />
                <h2 className="font-semibold text-slate-900">Side-by-Side Carrier Matrix</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddQuote((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Carrier Quote
              </button>
            </div>

            {showAddQuote && (
              <div className="p-4 bg-slate-50 border-b border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Carrier Templates:
                  </span>
                  {CARRIER_QUOTE_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => {
                        setNewCarrier(tpl.option.carrier);
                        setNewPlan(tpl.option.planName);
                        setNewPremium(String(tpl.option.annualPremium));
                        setNewDeductible(tpl.option.deductibleSummary);
                      }}
                      className="px-2.5 py-1 rounded-md bg-white border border-slate-200 hover:bg-slate-100 text-[11px] font-medium text-slate-700 cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={handleAddQuoteOption}
                  className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Carrier Name</label>
                    <input
                      required
                      value={newCarrier}
                      onChange={(e) => setNewCarrier(e.target.value)}
                      placeholder="e.g. Liberty Mutual"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Plan Name</label>
                    <input
                      value={newPlan}
                      onChange={(e) => setNewPlan(e.target.value)}
                      placeholder="e.g. Premier Plan"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Annual Premium ({selected.currency})</label>
                    <input
                      required
                      type="number"
                      value={newPremium}
                      onChange={(e) => setNewPremium(e.target.value)}
                      placeholder="2850"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Deductibles</label>
                    <input
                      value={newDeductible}
                      onChange={(e) => setNewDeductible(e.target.value)}
                      placeholder="$1,000 Flat"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                  >
                    Save Option
                  </button>
                </form>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
              {analysis.map((item) => {
                const quote = selected.quotes.find((q) => q.id === item.quoteId)!;
                const isRec = selected.recommendedQuoteId === quote.id;
                const sign = item.deltaVsExpiring > 0 ? "+" : "";
                return (
                  <div
                    key={quote.id}
                    className={`p-5 flex flex-col justify-between space-y-4 ${isRec ? "bg-emerald-50/40" : "bg-white"}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-slate-900">{quote.carrier}</div>
                          <div className="text-xs text-slate-500">{quote.planName}</div>
                        </div>
                        {isRec && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shrink-0">
                            <Star className="w-3 h-3" /> Recommended
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="text-2xl font-bold text-slate-900">
                          {formatCurrency(quote.annualPremium, selected.currency)}
                          <span className="text-xs font-normal text-slate-500">/yr</span>
                        </div>
                        <div
                          className={`text-xs font-semibold mt-0.5 ${
                            item.deltaVsExpiring <= 0 ? "text-emerald-700" : "text-amber-700"
                          }`}
                        >
                          {sign}
                          {formatCurrency(item.deltaVsExpiring, selected.currency)} ({sign}
                          {item.deltaPercentVsExpiring}%) vs expiring
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {item.badges.map((b) => (
                          <span
                            key={b}
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              b.includes("Warning")
                                ? "bg-rose-100 text-rose-700"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {b}
                          </span>
                        ))}
                      </div>

                      <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-200/70">
                        <span className="font-semibold text-slate-800 block">Deductibles / Co-Pay</span>
                        {quote.deductibleSummary}
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Key Coverages
                        </div>
                        {quote.coverages.map((c) => (
                          <div key={c.code} className="flex items-center justify-between text-xs">
                            <span className="text-slate-600 truncate pr-2">{c.label}</span>
                            <span className="font-semibold text-slate-900 shrink-0">
                              {c.limitDisplay || formatCurrency(c.limit, selected.currency)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {item.gapsVsExpiring.length > 0 ? (
                        <div className="rounded-lg bg-rose-50 border border-rose-200 p-2.5 space-y-1">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-rose-700">
                            <AlertTriangle className="w-3.5 h-3.5" /> Coverage Gaps vs. Expiring
                          </div>
                          {item.gapsVsExpiring.map((g, i) => (
                            <div key={i} className="text-[11px] text-rose-800">
                              &bull; {g}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5 flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> Matches or exceeds all expiring terms
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={saving || isRec}
                      onClick={() => handleRecommend(quote.id)}
                      className={`w-full py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        isRec
                          ? "bg-emerald-100 text-emerald-800 cursor-default"
                          : "bg-slate-900 hover:bg-slate-800 text-white"
                      }`}
                    >
                      {isRec ? "Selected as Agent Recommendation" : "Set as Recommended Option"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Agent Note + Client-Ready Email / WhatsApp Copy */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <h3 className="font-semibold text-sm text-slate-900">Agent Recommendation Note (Included in PDF &amp; Message)</h3>
              <textarea
                value={agentNote}
                onChange={(e) => setAgentNote(e.target.value)}
                rows={5}
                className="w-full rounded-lg border border-slate-300 p-3 text-xs text-slate-800 leading-relaxed"
              />
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveNote}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
              >
                {saving ? "Saving..." : "Save Note to Pack"}
              </button>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setChannel("email")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      channel === "email" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" /> Formal Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setChannel("whatsapp")}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      channel === "whatsapp" ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp (APAC / Mobile)
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-800 cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied!" : "Copy Message"}
                </button>
              </div>
              <pre className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed max-h-72 overflow-y-auto">
                {clientCopy}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
