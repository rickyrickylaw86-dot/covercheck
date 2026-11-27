import { NextRequest, NextResponse } from "next/server";
import { getAgencySettings } from "@/lib/db";
import { extractTextFromUpload, parsePolicyWithOptionalLLM } from "@/lib/policy-parser";
import { PracticeType } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const contentType = req.headers.get("content-type") || "";
    let rawText = "";
    let practiceHint: PracticeType | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      const hint = formData.get("practice");
      if (typeof hint === "string" && ["pc", "commercial", "life_takaful"].includes(hint)) {
        practiceHint = hint as PracticeType;
      }
      if (file instanceof File) {
        const buffer = Buffer.from(await file.arrayBuffer());
        rawText = await extractTextFromUpload(buffer, file.name);
      } else {
        const textField = formData.get("text");
        if (typeof textField === "string") rawText = textField;
      }
    } else {
      const body = (await req.json()) as { text?: string; practice?: PracticeType };
      rawText = body.text || "";
      practiceHint = body.practice;
    }

    if (!rawText.trim()) {
      return NextResponse.json({ error: "No policy text or readable PDF content provided." }, { status: 400 });
    }

    const settings = getAgencySettings();
    const result = await parsePolicyWithOptionalLLM(rawText, practiceHint, {
      provider: settings.llmProvider,
      apiKey: settings.llmApiKey,
      model: settings.llmModel,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to parse document" },
      { status: 500 }
    );
  }
}
