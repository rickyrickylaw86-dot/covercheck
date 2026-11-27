import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings, updateAgencySettings } from "@/lib/db";
import { AgencySettings } from "@/lib/types";

export async function GET() {
  const settings = getAgencySettings();
  return NextResponse.json({
    settings: {
      ...settings,
      hasEnvOpenAi: Boolean(process.env.OPENAI_API_KEY),
      hasEnvGemini: Boolean(process.env.GEMINI_API_KEY),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const body = (await req.json()) as Partial<AgencySettings>;
  const updated = updateAgencySettings(body);
  return NextResponse.json({ settings: updated });
}
