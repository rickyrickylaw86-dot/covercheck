"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ShieldCheck, CheckCircle2, AlertTriangle, Send } from "lucide-react";

interface PortalInfo {
  agencyName: string;
  agentName: string;
  agencyPhone: string;
  client: {
    id: string;
    slug: string;
    name: string;
    activePolicies: Array<{
      lineOfBusiness: string;
      carrier: string;
      expiryDate: string;
      endorsements: string[];
    }>;
  };
}

export default function ClientCoiPortalPage() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug;

  const [portal, setPortal] = useState<PortalInfo | null>(null);
  const [notFound, setNotFound] = useState(false);

  const [holderName, setHolderName] = useState("");
  const [holderAddress, setHolderAddress] = useState("");
  const [holderEmail, setHolderEmail] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [glEachOccurrence, setGlEachOccurrence] = useState("1000000");
  const [glGeneralAggregate, setGlGeneralAggregate] = useState("2000000");
  const [additionalInsured, setAdditionalInsured] = useState(true);
  const [primaryAndNonContributory, setPrimaryAndNonContributory] = useState(false);
  const [waiverOfSubrogation, setWaiverOfSubrogation] = useState(false);
  const [noticeOfCancellation30Days, setNoticeOfCancellation30Days] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    complianceStatus: string;
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!slug) return;
    fetch(`/api/portal/coi/${slug}`)
      .then((r) => {
        if (!r.ok) {
          setNotFound(true);
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (d) setPortal(d as PortalInfo);
      });
  }, [slug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/portal/coi/${slug}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          holderName,
          holderAddress,
          holderEmail,
          projectDescription,
          requiredLimits: {
            glEachOccurrence: Number(glEachOccurrence) || 0,
            glGeneralAggregate: Number(glGeneralAggregate) || 0,
          },
          requestedWordings: {
            additionalInsured,
            primaryAndNonContributory,
            waiverOfSubrogation,
            noticeOfCancellation30Days,
          },
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmittedResult({ complianceStatus: data.complianceStatus, message: data.message });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (notFound) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="bg-white rounded-xl border border-slate-200 p-8 max-w-md text-center">
          <h1 className="text-lg font-bold text-slate-900">COI Portal Not Found</h1>
          <p className="text-sm text-slate-500 mt-2">Please check the self-serve link provided by your insurance agent.</p>
        </div>
      </div>
    );
  }

  if (!portal) {
    return <div className="min-h-screen flex items-center justify-center text-slate-500 text-sm">Loading portal...</div>;
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Branded Header */}
        <div className="bg-slate-950 text-white rounded-2xl p-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">
                24/7 Self-Serve COI Request Portal
              </div>
              <h1 className="text-xl font-bold">{portal.client.name}</h1>
              <div className="text-xs text-slate-400 mt-0.5">
                Serviced by {portal.agencyName} ({portal.agencyPhone})
              </div>
            </div>
          </div>
        </div>

        {/* Active Policies Summary */}
        <div className="bg-white rounded-xl border border-slate-200 p-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
            Active Policies on File
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {portal.client.activePolicies.map((p, idx) => (
              <div key={idx} className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs">
                <div className="font-semibold text-slate-900">{p.lineOfBusiness}</div>
                <div className="text-slate-500">{p.carrier} &bull; Exp {p.expiryDate}</div>
              </div>
            ))}
          </div>
        </div>

        {submittedResult ? (
          <div
            className={`rounded-2xl border p-6 space-y-3 ${
              submittedResult.complianceStatus === "pass"
                ? "bg-emerald-50 border-emerald-200"
                : "bg-amber-50 border-amber-200"
            }`}
          >
            <div className="flex items-center gap-2 font-bold text-slate-900">
              {submittedResult.complianceStatus === "pass" ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-amber-600" />
              )}
              COI Request Submitted
            </div>
            <p className="text-sm text-slate-700">{submittedResult.message}</p>
            <button
              type="button"
              onClick={() => {
                setSubmittedResult(null);
                setHolderName("");
                setHolderAddress("");
                setHolderEmail("");
                setProjectDescription("");
              }}
              className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer"
            >
              Submit Another Request
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-bold text-slate-900">Certificate Holder Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Certificate Holder Name *</label>
                <input
                  required
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value)}
                  placeholder="e.g. Skanska USA Building Inc."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Holder Email (for delivery)</label>
                <input
                  type="email"
                  value={holderEmail}
                  onChange={(e) => setHolderEmail(e.target.value)}
                  placeholder="compliance@gc.example"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Certificate Holder Mailing Address *</label>
              <input
                required
                value={holderAddress}
                onChange={(e) => setHolderAddress(e.target.value)}
                placeholder="100 Main Plaza, Columbus, OH 43215"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Project / Contract Description *</label>
              <input
                required
                value={projectDescription}
                onChange={(e) => setProjectDescription(e.target.value)}
                placeholder="e.g. Chiller Plant Replacement — Job #2026-44"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Required GL Each Occurrence ($)</label>
                <input
                  type="number"
                  value={glEachOccurrence}
                  onChange={(e) => setGlEachOccurrence(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Required GL General Aggregate ($)</label>
                <input
                  type="number"
                  value={glGeneralAggregate}
                  onChange={(e) => setGlGeneralAggregate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Special Wording / Endorsements Required by Contract</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-700">
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={additionalInsured}
                    onChange={(e) => setAdditionalInsured(e.target.checked)}
                  />
                  Additional Insured (CG 20 10 / 20 37)
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={primaryAndNonContributory}
                    onChange={(e) => setPrimaryAndNonContributory(e.target.checked)}
                  />
                  Primary &amp; Non-Contributory (CG 20 01)
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waiverOfSubrogation}
                    onChange={(e) => setWaiverOfSubrogation(e.target.checked)}
                  />
                  Waiver of Subrogation (CG 24 04)
                </label>
                <label className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticeOfCancellation30Days}
                    onChange={(e) => setNoticeOfCancellation30Days(e.target.checked)}
                  />
                  30-Day Notice of Cancellation
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {submitting ? "Running Compliance Check..." : "Submit COI Request"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
