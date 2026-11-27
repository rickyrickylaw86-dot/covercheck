"use client";

import React, { useEffect, useState } from "react";
import { Save, CheckCircle2, Cpu, Building2 } from "lucide-react";
import { AgencySettings } from "@/lib/types";

export default function SettingsPage() {
  const [settings, setSettings] = useState<AgencySettings | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((d: { settings: AgencySettings }) => setSettings(d.settings));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
      }
    } finally {
      setSaving(false);
    }
  };

  if (!settings) {
    return <div className="text-sm text-slate-500">Loading settings...</div>;
  }

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agency Branding &amp; AI Parser Settings</h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Agency details appear on generated Client Renewal Comparison Packs, ACORD 25 COIs, and carrier emails.
        </p>
      </div>

      {/* Agency Identity */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Building2 className="w-4 h-4 text-slate-600" />
          Agency &amp; Producer Profile
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Agency Name</label>
            <input
              value={settings.agencyName}
              onChange={(e) => setSettings({ ...settings, agencyName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Lead Agent / Producer Name</label>
            <input
              value={settings.agentName}
              onChange={(e) => setSettings({ ...settings, agentName: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Producer License #</label>
            <input
              value={settings.licenseNumber}
              onChange={(e) => setSettings({ ...settings, licenseNumber: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Agency Phone</label>
            <input
              value={settings.phone}
              onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Service Email</label>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => setSettings({ ...settings, email: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Office Address</label>
            <input
              value={settings.address}
              onChange={(e) => setSettings({ ...settings, address: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </section>

      {/* Optional AI Extraction */}
      <section className="bg-white rounded-xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-slate-900">
          <Cpu className="w-4 h-4 text-emerald-600" />
          PDF Extraction Mode (Optional LLM Enrichment)
        </div>
        <p className="text-xs text-slate-500">
          CoverCheck runs 100% offline in <strong>Deterministic Local Mode</strong> by default. Optionally connect an OpenAI or Gemini API key to parse messy unstructured carrier PDFs with automatic local fallback.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">Extraction Engine</label>
            <select
              value={settings.llmProvider}
              onChange={(e) =>
                setSettings({ ...settings, llmProvider: e.target.value as AgencySettings["llmProvider"] })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="none">Deterministic Local Mode (Offline, Zero Cost)</option>
              <option value="openai">OpenAI (gpt-4o-mini)</option>
              <option value="gemini">Google Gemini (gemini-2.0-flash)</option>
            </select>
          </div>

          {settings.llmProvider !== "none" && (
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">API Key (stored locally in SQLite)</label>
              <input
                type="password"
                value={settings.llmApiKey}
                onChange={(e) => setSettings({ ...settings, llmApiKey: e.target.value })}
                placeholder="Paste API key or set in .env.local"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          )}
        </div>
      </section>

      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? "Saving..." : "Save Settings"}
        </button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-4 h-4" /> Settings saved to SQLite
          </span>
        )}
      </div>
    </form>
  );
}
