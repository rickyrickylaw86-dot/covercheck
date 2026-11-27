import zlib from "node:zlib";
import { CurrencyCode, CoverageItem, EndorsementItem, NormalizedPolicy, PracticeType } from "./types";
import { parseCurrencyNumber } from "./format";

export interface ParseResult {
  policy: NormalizedPolicy;
  mode: "deterministic" | "llm";
  warnings: string[];
}

export interface LlmConfig {
  provider: "none" | "openai" | "gemini";
  apiKey?: string;
  model?: string;
}

function decodePdfLiteralStrings(content: string): string[] {
  const chunks: string[] = [];
  const regex = /\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj|\[([^\]]+)\]\s*TJ/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (match[1]) {
      chunks.push(match[1].replace(/\\([()\\])/g, "$1"));
    } else if (match[2]) {
      const inner = match[2].match(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g) || [];
      chunks.push(inner.map((s) => s.slice(1, -1).replace(/\\([()\\])/g, "$1")).join(""));
    }
  }
  return chunks;
}

export async function extractTextFromUpload(buffer: Buffer, filename: string): Promise<string> {
  const lower = filename.toLowerCase();
  if (!lower.endsWith(".pdf")) {
    return buffer.toString("utf-8");
  }

  // Lightweight zero-dependency PDF text extractor (handles uncompressed & FlateDecode streams)
  const rawLatin = buffer.toString("latin1");
  const lines: string[] = [];

  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let m: RegExpExecArray | null;
  while ((m = streamRegex.exec(rawLatin)) !== null) {
    const streamStr = m[1];
    const streamBuf = Buffer.from(streamStr, "latin1");
    let decoded = streamStr;
    try {
      decoded = zlib.inflateSync(streamBuf).toString("latin1");
    } catch {
      // Not FlateDecode compressed; inspect as plain PDF content stream
    }
    const extracted = decodePdfLiteralStrings(decoded);
    if (extracted.length > 0) {
      lines.push(extracted.join("\n"));
    }
  }

  if (lines.length > 0) {
    return lines.join("\n");
  }
  return rawLatin.replace(/[^\x20-\x7E\r\n]/g, " ");
}

function detectCurrency(rawText: string, practice: PracticeType): CurrencyCode {
  if (/\b(MYR|RM)\b/i.test(rawText)) return "MYR";
  if (/\b(SGD|S\$)\b/i.test(rawText)) return "SGD";
  if (practice === "life_takaful" && /ringgit|selangor|kuala lumpur|takaful/i.test(rawText)) {
    return "MYR";
  }
  return "USD";
}

function detectPractice(rawText: string, hint?: PracticeType): PracticeType {
  if (hint) return hint;
  if (/takaful|hibah|medical card|room & board|critical illness|hospital & surgical/i.test(rawText)) {
    return "life_takaful";
  }
  if (/general aggregate|each occurrence|commercial general liability|workers comp|cg 20 10|fleet/i.test(rawText)) {
    return "commercial";
  }
  return "pc";
}

function extractField(rawText: string, patterns: RegExp[], fallback = ""): string {
  for (const regex of patterns) {
    const m = rawText.match(regex);
    if (m && m[1]) {
      return m[1].trim();
    }
  }
  return fallback;
}

function normalizeDate(raw: string): string {
  if (!raw) return "";
  const iso = raw.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const slash = raw.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slash) {
    const mm = slash[1].padStart(2, "0");
    const dd = slash[2].padStart(2, "0");
    return `${slash[3]}-${mm}-${dd}`;
  }
  return raw.trim();
}

function extractSectionLines(rawText: string, headerRegex: RegExp): string[] {
  const lines = rawText.split(/\r?\n/);
  const result: string[] = [];
  let inSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!inSection) {
      if (headerRegex.test(trimmed)) {
        inSection = true;
      }
      continue;
    }
    if (!trimmed) {
      if (result.length > 0) break;
      continue;
    }
    if (/^[A-Z][A-Z\s/&()-]{3,}:$/.test(trimmed)) {
      break;
    }
    result.push(trimmed);
  }
  return result;
}

function slugCode(label: string): string {
  return label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 40);
}

export function parsePolicyText(rawText: string, practiceHint?: PracticeType): ParseResult {
  const warnings: string[] = [];
  const practice = detectPractice(rawText, practiceHint);
  const currency = detectCurrency(rawText, practice);

  const insuredName = extractField(
    rawText,
    [
      /Insured Name\s*:\s*(.+)/i,
      /Named Insured\s*:\s*(.+)/i,
      /Policyholder\s*:\s*(.+)/i,
      /Participant\s*:\s*(.+)/i,
    ],
    "Unknown Insured"
  );

  const insuredAddress = extractField(
    rawText,
    [/Insured Address\s*:\s*(.+)/i, /Address\s*:\s*(.+)/i, /Location\s*:\s*(.+)/i],
    ""
  );

  const policyNumber = extractField(
    rawText,
    [
      /Policy Number\s*:\s*([A-Z0-9-]+)/i,
      /Policy\s*#\s*:\s*([A-Z0-9-]+)/i,
      /Certificate No\.?\s*:\s*([A-Z0-9-]+)/i,
    ],
    "UNKNOWN-POL"
  );

  const carrier = extractField(
    rawText,
    [/Carrier\s*:\s*(.+)/i, /Insurer\s*:\s*(.+)/i, /Underwriter\s*:\s*(.+)/i, /Operator\s*:\s*(.+)/i],
    "Unknown Carrier"
  );

  const lineOfBusiness = extractField(
    rawText,
    [/Line of Business\s*:\s*(.+)/i, /Coverage Type\s*:\s*(.+)/i, /Plan Name\s*:\s*(.+)/i],
    practice === "commercial"
      ? "Commercial General Liability"
      : practice === "life_takaful"
        ? "Family Medical & Takaful"
        : "Homeowners HO-3"
  );

  const effectiveDate = normalizeDate(
    extractField(rawText, [/Effective Date\s*:\s*(.+)/i, /Policy Period\s*:\s*([\d/-]+)\s*to/i], "")
  );
  const expiryDate = normalizeDate(
    extractField(
      rawText,
      [/Expiry Date\s*:\s*(.+)/i, /Expiration Date\s*:\s*(.+)/i, /Policy Period\s*:\s*[\d/-]+\s*to\s*([\d/-]+)/i],
      ""
    )
  );

  const premiumRaw = extractField(
    rawText,
    [
      /Annual Premium\s*:\s*(.+)/i,
      /Total Premium\s*:\s*(.+)/i,
      /Annual Contribution\s*:\s*(.+)/i,
    ],
    "0"
  );
  const annualPremium = parseCurrencyNumber(premiumRaw);

  // Parse coverages section
  const coverageLines = extractSectionLines(rawText, /^COVERAGES\s*:?$/i);
  const coverages: CoverageItem[] = [];
  for (const line of coverageLines) {
    const clean = line.replace(/^[-*•]\s*/, "");
    const parts = clean.split("|").map((p) => p.trim());
    const main = parts[0] || "";
    const colonIdx = main.indexOf(":");
    if (colonIdx === -1) continue;
    const label = main.slice(0, colonIdx).trim();
    const limitDisplay = main.slice(colonIdx + 1).trim();
    const limit = parseCurrencyNumber(limitDisplay);

    let deductible: number | undefined;
    let deductibleDisplay: string | undefined;
    let coPaymentPercent: number | undefined;

    for (const part of parts.slice(1)) {
      const dedMatch = part.match(/Deductible\s*:\s*(.+)/i);
      if (dedMatch) {
        deductibleDisplay = dedMatch[1].trim();
        deductible = parseCurrencyNumber(deductibleDisplay);
      }
      const coPayMatch = part.match(/Co-?Pay(?:ment)?\s*:\s*(\d+(?:\.\d+)?)\s*%/i);
      if (coPayMatch) {
        coPaymentPercent = Number(coPayMatch[1]);
      }
    }

    coverages.push({
      code: slugCode(label),
      label,
      limit,
      limitDisplay,
      deductible,
      deductibleDisplay,
      coPaymentPercent,
    });
  }

  // Parse endorsements / riders
  const endorsementLines = extractSectionLines(rawText, /^(ENDORSEMENTS|RIDERS|ENDORSEMENTS\s*&\s*RIDERS)\s*:?$/i);
  const endorsements: EndorsementItem[] = endorsementLines.map((line) => {
    const name = line.replace(/^[-*•]\s*/, "").trim();
    return {
      code: slugCode(name.replace(/\(.*?\)/g, "").trim()),
      name,
      included: true,
    };
  });

  // Parse exclusions
  const exclusionLines = extractSectionLines(rawText, /^EXCLUSIONS\s*:?$/i);
  const exclusions = exclusionLines.map((line) => line.replace(/^[-*•]\s*/, "").trim());

  if (coverages.length === 0) {
    warnings.push("No structured COVERAGES section detected; review parsed fields before sign-off.");
  }

  return {
    policy: {
      insuredName,
      insuredAddress,
      policyNumber,
      carrier,
      practice,
      lineOfBusiness,
      effectiveDate,
      expiryDate,
      currency,
      annualPremium,
      coverages,
      endorsements,
      exclusions,
      rawText,
    },
    mode: "deterministic",
    warnings,
  };
}

export async function parsePolicyWithOptionalLLM(
  rawText: string,
  practiceHint?: PracticeType,
  llmConfig?: LlmConfig
): Promise<ParseResult> {
  const provider = llmConfig?.provider ?? "none";
  const apiKey =
    llmConfig?.apiKey ||
    (provider === "openai" ? process.env.OPENAI_API_KEY : provider === "gemini" ? process.env.GEMINI_API_KEY : "");

  if (provider === "none" || !apiKey) {
    return parsePolicyText(rawText, practiceHint);
  }

  const prompt = `Extract the insurance policy text into strict JSON matching this TypeScript interface:
{
  "insuredName": string,
  "insuredAddress": string,
  "policyNumber": string,
  "carrier": string,
  "practice": "pc" | "commercial" | "life_takaful",
  "lineOfBusiness": string,
  "effectiveDate": "YYYY-MM-DD",
  "expiryDate": "YYYY-MM-DD",
  "currency": "USD" | "MYR" | "SGD",
  "annualPremium": number,
  "coverages": [{ "code": string, "label": string, "limit": number, "limitDisplay": string, "deductible": number, "deductibleDisplay": string, "coPaymentPercent": number }],
  "endorsements": [{ "code": string, "name": string, "included": true }],
  "exclusions": [string]
}
Return ONLY valid JSON with no markdown fences.

POLICY TEXT:
${rawText.slice(0, 12000)}`;

  try {
    let jsonText = "";
    if (provider === "openai") {
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: llmConfig?.model || "gpt-4o-mini",
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: "You extract insurance policy declarations into strict JSON." },
            { role: "user", content: prompt },
          ],
          temperature: 0,
        }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
      jsonText = data.choices?.[0]?.message?.content || "";
    } else if (provider === "gemini") {
      const model = llmConfig?.model || "gemini-2.0-flash";
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: "application/json", temperature: 0 },
          }),
        }
      );
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      jsonText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    }

    const parsed = JSON.parse(jsonText) as NormalizedPolicy;
    if (!parsed.insuredName || !Array.isArray(parsed.coverages)) {
      throw new Error("Incomplete LLM JSON response");
    }
    return {
      policy: { ...parsed, rawText },
      mode: "llm",
      warnings: [],
    };
  } catch (err) {
    const fallback = parsePolicyText(rawText, practiceHint);
    fallback.warnings.push(
      `LLM extraction unavailable (${err instanceof Error ? err.message : "unknown error"}); fell back to Deterministic Local Mode.`
    );
    return fallback;
  }
}
