import { NextRequest, NextResponse } from "next/server";
import { createPilotLead, listPilotLeads } from "@/lib/db";

export async function GET() {
  return NextResponse.json({ leads: listPilotLeads() });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      agencyName?: string;
      contactName?: string;
      email?: string;
      practice?: string;
      teamSize?: string;
      notes?: string;
    };

    if (!body.agencyName?.trim() || !body.contactName?.trim() || !body.email?.trim()) {
      return NextResponse.json(
        { error: "Agency name, contact name, and email are required." },
        { status: 400 }
      );
    }

    const lead = createPilotLead({
      agencyName: body.agencyName.trim(),
      contactName: body.contactName.trim(),
      email: body.email.trim(),
      practice: body.practice || "Independent P&C",
      teamSize: body.teamSize || "2-5 producers",
      notes: body.notes?.trim() || "",
    });

    return NextResponse.json({ lead });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save pilot request" },
      { status: 500 }
    );
  }
}
