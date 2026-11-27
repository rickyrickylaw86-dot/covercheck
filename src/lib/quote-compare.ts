import { CurrencyCode, NormalizedPolicy, QuoteAnalysisItem, QuoteOption } from "./types";
import { formatCurrency } from "./format";

function normalizeKey(str: string): string {
  return str
    .toLowerCase()
    .replace(/\(.*?\)/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function analyzeQuotes(expiring: NormalizedPolicy, quotes: QuoteOption[]): QuoteAnalysisItem[] {
  if (quotes.length === 0) return [];

  const lowestPremium = Math.min(...quotes.map((q) => q.annualPremium));

  const rawItems: QuoteAnalysisItem[] = quotes.map((quote) => {
    const deltaVsExpiring = quote.annualPremium - expiring.annualPremium;
    const deltaPercentVsExpiring =
      expiring.annualPremium > 0 ? Math.round((deltaVsExpiring / expiring.annualPremium) * 1000) / 10 : 0;

    const gapsVsExpiring: string[] = [];
    const upgradesVsExpiring: string[] = [];
    let coverageScore = 70;

    const quoteCovMap = new Map(quote.coverages.map((c) => [normalizeKey(c.label), c]));
    for (const expCov of expiring.coverages) {
      const qCov = quoteCovMap.get(normalizeKey(expCov.label));
      if (!qCov) {
        gapsVsExpiring.push(`Missing ${expCov.label}`);
        coverageScore -= 15;
      } else if (expCov.limit > 0 && qCov.limit < expCov.limit) {
        gapsVsExpiring.push(
          `${expCov.label} lower (${formatCurrency(qCov.limit, quote.currency)} vs ${formatCurrency(expCov.limit, quote.currency)})`
        );
        coverageScore -= 12;
      } else if (expCov.limit > 0 && qCov.limit > expCov.limit) {
        upgradesVsExpiring.push(`${expCov.label} increased to ${formatCurrency(qCov.limit, quote.currency)}`);
        coverageScore += 10;
      }
      if ((qCov?.coPaymentPercent ?? 0) > (expCov.coPaymentPercent ?? 0)) {
        gapsVsExpiring.push(`Adds ${qCov?.coPaymentPercent}% co-payment on ${expCov.label}`);
        coverageScore -= 12;
      }
    }

    const quoteEndSet = new Set(quote.endorsements.filter((e) => e.included).map((e) => normalizeKey(e.name)));
    for (const expEnd of expiring.endorsements.filter((e) => e.included)) {
      if (!quoteEndSet.has(normalizeKey(expEnd.name))) {
        gapsVsExpiring.push(`Missing endorsement: ${expEnd.name}`);
        coverageScore -= 10;
      }
    }
    for (const qEnd of quote.endorsements.filter((e) => e.included)) {
      const expHas = expiring.endorsements.some((e) => normalizeKey(e.name) === normalizeKey(qEnd.name));
      if (!expHas) {
        upgradesVsExpiring.push(`Includes ${qEnd.name}`);
        coverageScore += 8;
      }
    }

    coverageScore = Math.max(10, Math.min(100, coverageScore));

    return {
      quoteId: quote.id,
      carrier: quote.carrier,
      planName: quote.planName,
      annualPremium: quote.annualPremium,
      deltaVsExpiring,
      deltaPercentVsExpiring,
      badges: [],
      gapsVsExpiring,
      upgradesVsExpiring,
      coverageScore,
    };
  });

  const highestCoverageScore = Math.max(...rawItems.map((i) => i.coverageScore));

  for (const item of rawItems) {
    if (item.annualPremium === lowestPremium) item.badges.push("Lowest Premium");
    if (item.coverageScore === highestCoverageScore) item.badges.push("Broadest Coverage");
    if (item.gapsVsExpiring.length === 0 && item.deltaVsExpiring <= 0) {
      item.badges.push("Best Overall Value");
    } else if (item.gapsVsExpiring.length > 0) {
      item.badges.push("Coverage Gap Warning");
    }
  }

  return rawItems;
}

export function generateClientSummary(params: {
  clientName: string;
  currency: CurrencyCode;
  expiring: NormalizedPolicy;
  quotes: QuoteOption[];
  analysis: QuoteAnalysisItem[];
  recommendedQuoteId: string;
  agentNote: string;
  agencyName: string;
  agentName: string;
  channel: "email" | "whatsapp";
}): string {
  const {
    clientName,
    currency,
    expiring,
    quotes,
    analysis,
    recommendedQuoteId,
    agentNote,
    agencyName,
    agentName,
    channel,
  } = params;

  const recQuote = quotes.find((q) => q.id === recommendedQuoteId) || quotes[0];
  const recAnalysis = analysis.find((a) => a.quoteId === recQuote?.id);

  if (channel === "whatsapp") {
    const optionLines = analysis
      .map((a) => {
        const sign = a.deltaVsExpiring > 0 ? "+" : "";
        const gapTxt = a.gapsVsExpiring.length > 0 ? ` ⚠️ Note: ${a.gapsVsExpiring[0]}` : " ✅ No coverage gaps";
        const star = a.quoteId === recQuote?.id ? "⭐ " : "• ";
        return `${star}*${a.carrier} (${a.planName})*: ${formatCurrency(a.annualPremium, currency)}/yr (${sign}${a.deltaPercentVsExpiring}% vs current)${gapTxt}`;
      })
      .join("\n");

    return `Hi ${clientName} 👋,

I've completed your annual renewal review for your *${expiring.lineOfBusiness}* (currently ${formatCurrency(expiring.annualPremium, currency)}/yr, renewing ${expiring.expiryDate}).

Here are your top options side-by-side:
${optionLines}

*My Recommendation:* ${recQuote?.carrier} — ${recQuote?.planName} (${formatCurrency(recQuote?.annualPremium ?? 0, currency)}/yr).
${agentNote}

Reply *YES* if you'd like me to lock this in, or let me know a good time for a quick 5-min call!
— ${agentName}, ${agencyName}`;
  }

  const optionBlocks = analysis
    .map((a, i) => {
      const sign = a.deltaVsExpiring > 0 ? "+" : "";
      const gaps = a.gapsVsExpiring.length > 0 ? `Watch-outs: ${a.gapsVsExpiring.join("; ")}` : "Matches or exceeds all expiring limits.";
      const recTag = a.quoteId === recQuote?.id ? " [RECOMMENDED]" : "";
      return `${i + 1}. ${a.carrier} — ${a.planName}${recTag}
   Annual Premium: ${formatCurrency(a.annualPremium, currency)} (${sign}${formatCurrency(a.deltaVsExpiring, currency)} / ${sign}${a.deltaPercentVsExpiring}% vs expiring)
   Coverage Notes: ${gaps}`;
    })
    .join("\n\n");

  return `Subject: Your ${expiring.lineOfBusiness} Renewal Options — Side-by-Side Comparison

Dear ${clientName},

Your current ${expiring.lineOfBusiness} policy with ${expiring.carrier} (${formatCurrency(expiring.annualPremium, currency)}/year) is coming up for renewal on ${expiring.expiryDate}. I shopped the market and checked every limit and endorsement so you don't get caught by any silent coverage drops.

Here is a summary of your options:

${optionBlocks}

My Recommendation:
I recommend moving forward with ${recQuote?.carrier} (${recQuote?.planName}) at ${formatCurrency(recQuote?.annualPremium ?? 0, currency)}/year.${
    recAnalysis && recAnalysis.upgradesVsExpiring.length > 0
      ? ` Key upgrades include: ${recAnalysis.upgradesVsExpiring.join(", ")}.`
      : ""
  }

${agentNote}

I have attached the full side-by-side PDF comparison pack. Simply reply to this email to confirm your selection and I will handle the binding paperwork.

Best regards,
${agentName}
${agencyName}`;
}
