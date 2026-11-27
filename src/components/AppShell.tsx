"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShieldAlert,
  FileSpreadsheet,
  FileCheck2,
  Users,
  Presentation,
  Settings,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { usePractice } from "./PracticeContext";
import { PracticeFilter } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/", label: "Command Dashboard", icon: LayoutDashboard },
  { href: "/clients", label: "Clients & Onboarding", icon: Users },
  { href: "/checker", label: "Policy & Renewal Checker", icon: ShieldAlert },
  { href: "/quotes", label: "Quote Comparison Packs", icon: FileSpreadsheet },
  { href: "/coi", label: "COI Compliance Desk", icon: FileCheck2 },
  { href: "/demo-kit", label: "Demo & Pitch Kit", icon: Presentation },
  { href: "/settings", label: "Agency & AI Settings", icon: Settings },
];

const PRACTICES: Array<{ id: PracticeFilter; label: string }> = [
  { id: "all", label: "All Practices" },
  { id: "pc", label: "Independent P&C" },
  { id: "commercial", label: "Commercial Lines" },
  { id: "life_takaful", label: "Life, Medical & Takaful" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { practice, setPractice } = usePractice();

  // Public self-serve portal and marketing landing page use standalone clean layouts
  if (pathname?.startsWith("/portal") || pathname === "/landing") {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Left Sidebar */}
      <aside className="w-64 shrink-0 bg-slate-950 text-slate-100 flex flex-col border-r border-slate-800">
        <div className="px-5 py-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-bold text-base tracking-tight text-white">CoverCheck</div>
            <div className="text-[11px] text-slate-400">E&amp;O-Safe Agent Desk</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-slate-300 hover:bg-slate-900 hover:text-white border border-transparent"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/landing"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-xs text-emerald-300 border border-emerald-500/30 transition-colors"
          >
            <span>Public Landing Page</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
          </Link>
          <Link
            href="/portal/coi/apex-mechanical"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-xs text-slate-300 border border-slate-800 transition-colors"
          >
            <span>Preview Client COI Portal</span>
            <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
          </Link>
          <div className="text-[11px] text-slate-500 px-1">
            Local SQLite &bull; Offline-First Mode
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar with Practice Switcher */}
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 mr-1">
              Practice:
            </span>
            {PRACTICES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPractice(p.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  practice === p.id
                    ? "bg-slate-900 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>E&amp;O Audit Trail Active</span>
          </div>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
