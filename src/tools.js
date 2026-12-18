// MCP tool and server details for CarAdScanner UK (https://caradscanner.co.uk/mcp).
import { evaluatePayload, MAX_TEXT } from "./scan-core.js";

const SITE = "https://caradscanner.co.uk/";

function scanCarAdvert(args) {
  const text = typeof args.advertText === "string" ? args.advertText.trim() : "";
  if (!text) return { error: "advertText is required: paste the used car advert's title and description." };
  const num = (v) => (typeof v === "number" || typeof v === "string") ? v : undefined;
  const fuel = ["petrol", "diesel", "hybrid", "electric"].includes(args.fuel) ? args.fuel : "";
  const seller = ["private", "dealer"].includes(args.sellerType) ? args.sellerType : "";
  const r = evaluatePayload({
    text: text,
    ask: num(args.askingPrice),
    market: num(args.marketValue),
    year: num(args.year),
    miles: num(args.mileage),
    fuel: fuel,
    seller: seller
  });
  return {
    riskScore: r.riskScore,
    grade: r.grade,
    verdict: r.verdict,
    summary: r.triggeredFlags.length
      ? r.triggeredFlags.length + " warning sign" + (r.triggeredFlags.length === 1 ? "" : "s") + " in the advert wording. Check each one before you travel or pay anything."
      : "No warning phrases found in the advert wording. That is not proof the car or seller is genuine: still see the V5C logbook at the seller's home address and run a history check.",
    flags: r.triggeredFlags,
    positiveSignals: r.positiveSignals,
    categoryScores: r.vectorScores,
    estimatedHiddenCostGbp: r.estimatedHiddenCostGbp,
    trueAdjustedCostGbp: r.trueAdjustedCostGbp,
    textTrimmed: text.length > MAX_TEXT,
    method: "Pattern checks on the advert wording, plus price and mileage rules when those figures are given. This is not a vehicle history check and does not look the car up anywhere.",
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
    description: "Checks the wording of a UK used car advert (Gumtree, Facebook Marketplace, AutoTrader, eBay and similar) for scam and risk signs: deposit requests, 'seller abroad' or courier stories, missing V5C logbook, viewing away from home, disguised traders, 'sold as seen' wording, warning lights and mileage doubts. Optional price, year, mileage, fuel and seller type add price and mileage checks. Returns a 0-100 risk score, grade (A low, C caution, F high), each warning with the UK law or guidance behind it, and an estimate of hidden repair costs in GBP. Works on text only; it does not look the car up.",
    inputSchema: {
      type: "object",
      properties: {
        advertText: { type: "string", description: "The advert title and description, pasted as text (up to " + MAX_TEXT + " characters are checked).", maxLength: 20000 },
        askingPrice: { type: "number", description: "Asking price in GBP.", minimum: 0 },
        marketValue: { type: "number", description: "Typical UK price for the same car with no problems, in GBP. Used to spot too-good-to-be-true prices.", minimum: 0 },
        year: { type: "integer", description: "Year of first registration, for example 2018.", minimum: 1990, maximum: 2026 },
        mileage: { type: "integer", description: "Mileage shown in the advert.", minimum: 0 },
        fuel: { type: "string", enum: ["petrol", "diesel", "hybrid", "electric"], description: "Fuel type." },
        sellerType: { type: "string", enum: ["private", "dealer"], description: "Whether the advert says it is a private or trade seller." }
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
  instructions: "Use scan_car_advert when someone in the UK shares a used car advert or asks whether a listing looks like a scam. Pass the advert text, plus price, year, mileage, fuel and seller type if known. Explain each flag in plain English and suggest the next safe step: see the car and the V5C logbook at the seller's home address, never pay a deposit by bank transfer before viewing, and run a vehicle history check. The score reflects the advert wording only.",
  docsUrl: SITE + "mcp-server/",
  tools: TOOLS
};
