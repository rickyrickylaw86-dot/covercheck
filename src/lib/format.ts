import { CurrencyCode, PracticeFilter, PracticeType } from "./types";

export function formatCurrency(amount: number, currency: CurrencyCode = "USD"): string {
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString("en-US", {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const sign = amount < 0 ? "-" : "";
  if (currency === "MYR") return `${sign}RM ${formatted}`;
  if (currency === "SGD") return `${sign}S$${formatted}`;
  return `${sign}$${formatted}`;
}

export function practiceLabel(practice: PracticeFilter): string {
  switch (practice) {
    case "pc":
      return "Independent P&C";
    case "commercial":
      return "Commercial Lines";
    case "life_takaful":
      return "Life, Medical & Takaful";
    default:
      return "All Practices";
  }
}

export function practiceBadgeClass(practice: PracticeType): string {
  switch (practice) {
    case "pc":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "commercial":
      return "bg-indigo-50 text-indigo-700 border-indigo-200";
    case "life_takaful":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
  }
}

export function parseCurrencyNumber(raw: string): number {
  const cleaned = raw.replace(/[,$\s]|MYR|RM|SGD|S\$/gi, "").trim();
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  return match ? Number(match[0]) : 0;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
