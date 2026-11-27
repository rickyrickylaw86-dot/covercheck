import { NextRequest, NextResponse } from "next/server";
import {
  getAgencySettings,
  listAuditLogs,
  listClients,
  listCoiRequests,
  listPolicyChecks,
  listQuoteComparisons,
} from "@/lib/db";
import { PracticeFilter } from "@/lib/types";

export async function GET(req: NextRequest) {
  const practice = (req.nextUrl.searchParams.get("practice") || "all") as PracticeFilter;
  const checks = listPolicyChecks(practice);
  const quotes = listQuoteComparisons(practice);
  const cois = listCoiRequests();
  const clients = listClients(practice);
  const auditLogs = listAuditLogs(15);
  const settings = getAgencySettings();

  const openCriticalFlags = checks
    .filter((c) => c.status !== "resolved")
    .reduce((sum, c) => sum + c.criticalCount, 0);
  const pendingCois = cois.filter((c) => c.workflowStatus === "pending").length;
  const blockedCois = cois.filter((c) => c.complianceStatus === "blocked" && c.workflowStatus === "pending").length;
  // Conservative industry estimate: 35 min/policy check, 40 min/quote pack, 18 min/COI
  const minutesSaved = checks.length * 35 + quotes.length * 40 + cois.length * 18;

  return NextResponse.json({
    kpis: {
      openCriticalFlags,
      totalChecks: checks.length,
      pendingCois,
      blockedCois,
      quotePacks: quotes.length,
      hoursSaved: Math.round((minutesSaved / 60) * 10) / 10,
    },
    checks: checks.slice(0, 5),
    quotes: quotes.slice(0, 5),
    cois: cois.slice(0, 5),
    clients,
    auditLogs,
    settings: {
      agencyName: settings.agencyName,
      agentName: settings.agentName,
      defaultPractice: settings.defaultPractice,
      llmProvider: settings.llmProvider,
    },
  });
}
