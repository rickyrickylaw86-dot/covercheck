import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, getDb, listClients, listCoiRequests, logAudit } from "@/lib/db";
import { evaluateCoiRequest } from "@/lib/coi-compliance";
import { CoiRequestedWordings, CoiRequiredLimits } from "@/lib/types";

export async function GET() {
  const requests = listCoiRequests();
  const commercialClients = listClients("commercial");
  return NextResponse.json({ requests, commercialClients });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      clientId: string;
      holderName: string;
      holderAddress: string;
      holderEmail?: string;
      projectDescription: string;
      requiredLimits?: CoiRequiredLimits;
      requestedWordings?: CoiRequestedWordings;
      actor?: string;
    };

    if (!body.clientId || !body.holderName || !body.holderAddress || !body.projectDescription) {
      return NextResponse.json(
        { error: "clientId, holderName, holderAddress, and projectDescription are required." },
        { status: 400 }
      );
    }

    const clients = listClients("all");
    const client = clients.find((c) => c.id === body.clientId);
    if (!client) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 });
    }

    const requiredLimits: CoiRequiredLimits = body.requiredLimits || {};
    const requestedWordings: CoiRequestedWordings = body.requestedWordings || {
      additionalInsured: false,
      primaryAndNonContributory: false,
      waiverOfSubrogation: false,
      noticeOfCancellation30Days: false,
    };

    const settings = getAgencySettings();
    const compliance = evaluateCoiRequest(
      {
        clientName: client.name,
        holderName: body.holderName,
        projectDescription: body.projectDescription,
        requiredLimits,
        requestedWordings,
      },
      client.policies,
      settings.agencyName
    );

    const id = `coi-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const now = new Date().toISOString();
    const db = getDb();

    db.prepare(
      `INSERT INTO coi_requests (id, client_id, holder_name, holder_address, holder_email, project_description, required_limits_json, requested_wordings_json, compliance_result_json, compliance_status, workflow_status, certificate_number, issued_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NULL, NULL, ?)`
    ).run(
      id,
      client.id,
      body.holderName,
      body.holderAddress,
      body.holderEmail || "",
      body.projectDescription,
      JSON.stringify(requiredLimits),
      JSON.stringify(requestedWordings),
      JSON.stringify(compliance),
      compliance.overallStatus,
      now
    );

    logAudit(
      "coi_request",
      id,
      compliance.overallStatus === "blocked" ? "EO_COMPLIANCE_BLOCKED" : "COI_REQUEST_SUBMITTED",
      body.actor || settings.agentName,
      `COI request for ${body.holderName} (${client.name}) evaluated as ${compliance.overallStatus.toUpperCase()}.`
    );

    return NextResponse.json({
      id,
      complianceStatus: compliance.overallStatus,
      complianceResult: compliance,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create COI request" },
      { status: 500 }
    );
  }
}
