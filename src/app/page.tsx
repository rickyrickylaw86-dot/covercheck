"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  FileCheck2,
  FileSpreadsheet,
  Clock,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Activity,
} from "lucide-react";
import { usePractice } from "@/components/PracticeContext";
import { AuditLogRecord, CoiRequestRecord, PolicyCheckRecord, QuoteComparisonRecord } from "@/lib/types";
import { practiceBadgeClass, practiceLabel } from "@/lib/format";

interface DashboardData {
  kpis: {
    openCriticalFlags: number;
    totalChecks: number;
    pendingCois: number;
    blockedCois: number;
    quotePacks: number;
    hoursSaved: number;
  };
  checks: PolicyCheckRecord[];
  quotes: QuoteComparisonRecord[];
  cois: CoiRequestRecord[];
  auditLogs: AuditLogRecord[];
  settings: {
    agencyName: string;
    agentName: string;
    llmProvider: string;
  };
}

export default function DashboardPage() {
  const { practice } = usePractice();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/dashboard?practice=${practice}`)
      .then((r) => r.json())
      .then((d: DashboardData) => setData(d))
      .finally(() => setLoading(false));
  }, [practice]);

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-64 bg-slate-200 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white rounded-xl border border-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {data.settings.agencyName}
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Signed in as <span className="font-medium text-slate-700">{data.settings.agentName}</span> &bull; Showing{" "}
            <span className="font-medium text-slate-700">{practiceLabel(practice)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/checker"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-medium hover:bg-slate-800 transition-colors"
          >
            <ShieldAlert className="w-4 h-4" />
            New Policy Check
          </Link>
          <Link
            href="/coi"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-800 text-sm font-medium border border-slate-300 hover:bg-slate-50 transition-colors"
          >
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
            COI Queue
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Open Critical E&amp;O Flags</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{data.kpis.openCriticalFlags}</div>
          <div className="mt-1 text-xs text-rose-600 font-medium">
            Across {data.kpis.totalChecks} renewal audits
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Pending COI Requests</span>
            <FileCheck2 className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{data.kpis.pendingCois}</div>
          <div className="mt-1 text-xs text-amber-700 font-medium">
            {data.kpis.blockedCois} blocked by E&amp;O compliance gate
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Renewal Quote Packs</span>
            <FileSpreadsheet className="w-4 h-4 text-sky-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-slate-900">{data.kpis.quotePacks}</div>
          <div className="mt-1 text-xs text-slate-500">Ready for PDF / WhatsApp / Email</div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold uppercase tracking-wider">
            <span>Est. Admin Hours Saved</span>
            <Clock className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-emerald-700">{data.kpis.hoursSaved} hrs</div>
          <div className="mt-1 text-xs text-slate-500">Automated checks, packs &amp; COIs</div>
        </div>
      </div>

      {/* Main Two-Column Work Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Policy Checks + COI Desk */}
        <div className="lg:col-span-2 space-y-6">
          {/* Policy & Renewal Checks */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">Priority Policy &amp; Renewal Checks</h2>
                <p className="text-xs text-slate-500">Silent limit drops, deductible jumps &amp; dropped endorsements</p>
              </div>
              <Link href="/checker" className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1">
                Open Checker <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.checks.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">No policy checks for this practice yet.</div>
              ) : (
                data.checks.map((chk) => (
                  <Link
                    key={chk.id}
                    href={`/checker?id=${chk.id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <div className="min-w-0 pr-4">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm text-slate-900 truncate">{chk.title}</span>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${practiceBadgeClass(chk.practice)}`}>
                          {practiceLabel(chk.practice)}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {chk.renewal.carrier} &bull; #{chk.renewal.policyNumber} &bull; Status:{" "}
                        <span className="capitalize font-medium text-slate-700">{chk.status.replace("_", " ")}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {chk.criticalCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          {chk.criticalCount} Critical
                        </span>
                      )}
                      {chk.warningCount > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-medium">
                          {chk.warningCount} Warn
                        </span>
                      )}
                    </div>
                  </Link>
                ))
              )}
            </div>
          </section>

          {/* COI Queue */}
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-900">COI Request &amp; Compliance Gate</h2>
                <p className="text-xs text-slate-500">Incoming commercial certificate requests checked against active policies</p>
              </div>
              <Link href="/coi" className="text-xs font-medium text-emerald-700 hover:underline inline-flex items-center gap-1">
                Manage COIs <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.cois.map((coi) => (
                <Link
                  key={coi.id}
                  href="/coi"
                  className="flex items-center justify-between px-5 py-3.5 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0 pr-4">
                    <div className="font-medium text-sm text-slate-900 truncate">
                      {coi.holderName}{" "}
                      <span className="font-normal text-slate-500">for {coi.clientName}</span>
                    </div>
                    <div className="text-xs text-slate-500 truncate mt-0.5">{coi.projectDescription}</div>
                  </div>
                  <div className="shrink-0">
                    {coi.complianceStatus === "pass" ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        AUTO-PASS
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold">
                        <XCircle className="w-3.5 h-3.5" />
                        BLOCKED (E&amp;O)
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Audit Trail & Quote Packs */}
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-semibold text-slate-900">Renewal Quote Packs</h2>
              <Link href="/quotes" className="text-xs font-medium text-emerald-700 hover:underline">
                View All
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.quotes.map((q) => (
                <Link key={q.id} href={`/quotes?id=${q.id}`} className="block px-5 py-3.5 hover:bg-slate-50">
                  <div className="text-sm font-medium text-slate-900">{q.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {q.quotes.length} carrier options &bull; {q.currency}
                  </div>
                </Link>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
              <Activity className="w-4 h-4 text-slate-500" />
              <h2 className="font-semibold text-slate-900">E&amp;O Audit Log</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-80 overflow-y-auto">
              {data.auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                    <span className="text-slate-700">{log.action.replace(/_/g, " ")}</span>
                    <span>{new Date(log.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{log.details}</p>
                  <div className="text-[10px] text-slate-400 mt-1">Actor: {log.actor}</div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
