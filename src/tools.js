// MCP tool and server details for CarAdScanner UK (https://caradscanner.co.uk/mcp).
import { evaluatePayload, MAX_TEXT, MAX_MILES } from "./scan-core.js";

const SITE = "https://caradscanner.co.uk/";
const MAX_ADVERT_INPUT = 20000;
const MAX_PRICE = 250000;
const VALID_FUELS = ["petrol", "diesel", "hybrid", "electric"];
const VALID_SELLERS = ["private", "dealer"];

function maxYear() {
  return new Date().getFullYear() + 1;
}

function scanCarAdvert(args) {
  if (typeof args.advertText !== "string" || !args.advertText.trim()) {
    return { error: "advertText is required: paste the used car advert's title and description." };
  }
  const text = args.advertText.trim();
  if (text.length > MAX_ADVERT_INPUT) {
    return { error: "advertText must be " + MAX_ADVERT_INPUT + " characters or fewer." };
  }

  let askingPrice;
  if (args.askingPrice !== undefined && args.askingPrice !== null && args.askingPrice !== "") {
    const n = typeof args.askingPrice === "number" ? args.askingPrice : (typeof args.askingPrice === "string" ? Number(args.askingPrice.trim()) : NaN);
    if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) {
      return { error: "askingPrice must be a number between 0 and " + MAX_PRICE + "." };
    }
    askingPrice = n;
  }

  let marketValue;
  if (args.marketValue !== undefined && args.marketValue !== null && args.marketValue !== "") {
    const n = typeof args.marketValue === "number" ? args.marketValue : (typeof args.marketValue === "string" ? Number(args.marketValue.trim()) : NaN);
    if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) {
      return { error: "marketValue must be a number between 0 and " + MAX_PRICE + "." };
    }
    marketValue = n;
  }

  let year;
  if (args.year !== undefined && args.year !== null && args.year !== "") {
    const n = typeof args.year === "number" ? args.year : (typeof args.year === "string" ? Number(args.year.trim()) : NaN);
    const yrMax = maxYear();
    if (!Number.isInteger(n) || n < 1990 || n > yrMax) {
      return { error: "year must be an integer between 1990 and " + yrMax + "." };
    }
    year = n;
  }

  let mileage;
  if (args.mileage !== undefined && args.mileage !== null && args.mileage !== "") {
    const n = typeof args.mileage === "number" ? args.mileage : (typeof args.mileage === "string" ? Number(args.mileage.trim()) : NaN);
    if (!Number.isInteger(n) || n < 0 || n > MAX_MILES) {
      return { error: "mileage must be an integer between 0 and " + MAX_MILES + "." };
    }
    mileage = n;
  }

  let fuel = "";
  if (args.fuel !== undefined && args.fuel !== null && args.fuel !== "") {
    if (typeof args.fuel !== "string") return { error: "fuel must be one of: " + VALID_FUELS.join(", ") + "." };
    const norm = args.fuel.trim().toLowerCase();
    const mapped = norm === "ev" ? "electric" : norm;
    if (!VALID_FUELS.includes(mapped)) return { error: "fuel must be one of: " + VALID_FUELS.join(", ") + "." };
    fuel = mapped;
  }

  let seller = "";
  if (args.sellerType !== undefined && args.sellerType !== null && args.sellerType !== "") {
    if (typeof args.sellerType !== "string") return { error: "sellerType must be one of: " + VALID_SELLERS.join(", ") + "." };
    const norm = args.sellerType.trim().toLowerCase();
    const mapped = norm === "trade" ? "dealer" : norm;
    if (!VALID_SELLERS.includes(mapped)) return { error: "sellerType must be one of: " + VALID_SELLERS.join(", ") + "." };
    seller = mapped;
  }

  const r = evaluatePayload({
    text: text,
    ask: askingPrice,
    market: marketValue,
    year: year,
    miles: mileage,
    fuel: fuel,
    seller: seller
  });

  let summary;
  if (r.triggeredFlags.length) {
    summary = r.triggeredFlags.length + " warning sign" + (r.triggeredFlags.length === 1 ? "" : "s") + " in the advert wording. Check each one before you travel or pay anything.";
  } else if (r.shortTextWarning) {
    summary = "This text is very short (under 6 words or 30 characters), so no warning phrases were found. Paste the full advert wording for a fairer check, and still see the V5C logbook at the seller's home address and run a history check.";
  } else {
    summary = "No warning phrases found in the advert wording. That is not proof the car or seller is genuine: still see the V5C logbook at the seller's home address and run a history check.";
  }

  return {
    riskScore: r.riskScore,
    grade: r.grade,
    verdict: r.verdict,
    shortTextWarning: r.shortTextWarning,
    summary: summary,
    flags: r.triggeredFlags,
    positiveSignals: r.positiveSignals,
    categoryScores: r.vectorScores,
    estimatedRepairCostGbp: r.estimatedRepairCostGbp,
    estimatedHiddenCostGbp: r.estimatedHiddenCostGbp,
    estimatedScamExposureGbp: r.estimatedScamExposureGbp,
    trueAdjustedCostGbp: r.trueAdjustedCostGbp,
    textTrimmed: text.length > MAX_TEXT,
    method: "Pattern checks on the advert wording, plus price and mileage rules when those figures are given. Repair/extra cost estimates are kept separate from upfront deposit/escrow scam exposure. This is not a vehicle history check and does not look the car up anywhere.",
    jurisdiction: r.jurisdiction,
    moreHelp: {
      scanner: SITE,
      fakeDealerWebsites: SITE + "fake-car-dealer-websites/",
      mcpServer: SITE + "mcp-server/"
    }
  };
}

export const TOOLS = [
  {
    name: "scan_car_advert",
    title: "Scan a UK used car advert for scam and risk signs",
    description: "Checks the wording of a UK used car advert (Gumtree, Facebook Marketplace, AutoTrader, eBay and similar) for scam and risk signs: deposit requests, 'seller abroad' or courier stories, missing V5C logbook, viewing away from home, disguised traders, 'sold as seen' wording, warning lights and mileage doubts. Optional price, year, mileage, fuel and seller type add price and mileage checks. Returns a 0-100 risk score, grade (A low, C caution, F high), each warning with the UK law or guidance behind it, estimated repair/extra costs in GBP, and separate upfront deposit/escrow scam exposure in GBP. Works on text only; it does not look the car up.",
    inputSchema: {
      type: "object",
      properties: {
        advertText: { type: "string", description: "The advert title and description, pasted as text (up to " + MAX_TEXT + " characters are checked).", maxLength: MAX_ADVERT_INPUT },
        askingPrice: { type: "number", description: "Asking price in GBP.", minimum: 0, maximum: MAX_PRICE },
        marketValue: { type: "number", description: "Typical UK price for the same car with no problems, in GBP. Used to spot too-good-to-be-true prices.", minimum: 0, maximum: MAX_PRICE },
        year: { type: "integer", description: "Year of first registration, for example 2018.", minimum: 1990, maximum: maxYear() },
        mileage: { type: "integer", description: "Mileage shown in the advert.", minimum: 0, maximum: MAX_MILES },
        fuel: { type: "string", enum: VALID_FUELS, description: "Fuel type." },
        sellerType: { type: "string", enum: VALID_SELLERS, description: "Whether the advert says it is a private or trade seller." }
      },
      required: ["advertText"],
      additionalProperties: false
    },
    annotations: { title: "Scan a UK used car advert", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run: scanCarAdvert
  }
];

export const SERVER = {
  info: {
    name: "uk.co.caradscanner/advert-scanner",
    title: "CarAdScanner UK: used car advert scam checker",
    version: "1.0.0",
    websiteUrl: SITE
  },
  instructions: "Use scan_car_advert when someone in the UK shares a used car advert or asks whether a listing looks like a scam. Pass the advert text, plus price, year, mileage, fuel and seller type if known. Explain each flag in plain English, keep estimated repair costs distinct from potential scam exposure, and suggest the next safe step: see the car and the V5C logbook at the seller's home address, never pay a deposit by bank transfer before viewing, and run a vehicle history check. The score reflects the advert wording only.",
  docsUrl: SITE + "mcp-server/",
  tools: TOOLS
};
