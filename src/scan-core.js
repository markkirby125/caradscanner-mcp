// Advert text checks shared by /api/v1/scan-listing and the /mcp endpoint.
// Pattern matching on the advert wording only: no network calls, nothing stored.
const ONE_KEY_RE = /\b(1 key|one key|only one key)\b/i;

export const RULES = [
  { id: "deposit_scam", cat: "scam", sev: "critical", weight: 34, costMin: 0, costMax: 0, scamMin: 250, scamMax: 2500, law: "Fraud Act 2006 / Report Fraud", re: /(?:(?<![a-z0-9_])£\d+\s?(?:bank transfer\s)?deposit\b|\b(?:deposit to hold|bank transfer (?:only |to hold|before)|pay (?:a )?deposit|reserve it|lots of interest)\b)/i, title: "Asks for a deposit before you have seen the car" },
  { id: "escrow_shipping", cat: "scam", sev: "critical", weight: 36, costMin: 0, costMax: 0, scamMin: 1500, scamMax: 10000, law: "Fraud Act 2006 (escrow and ghost-car scams)", re: /\b(courier delivery|transport company|shipping company|buyer protection|escrow|working offshore|working abroad|moving abroad|divorce sale|military deployment)\b/i, title: "'Seller abroad', delivery firm or 'escrow' story" },
  { id: "off_platform", cat: "scam", sev: "warn", weight: 14, costMin: 0, costMax: 0, law: "Gumtree: How to Buy Safely on Gumtree", re: /\b(message me on whatsapp|off facebook|email me directly|text my (other |work )?number|contact my (husband|wife|brother|agent))\b/i, title: "Wants to chat away from the advert site, or through someone else" },
  { id: "no_v5c", cat: "paperwork", sev: "critical", weight: 28, costMin: 0, costMax: 0, law: "GOV.UK: Vehicle registration, new and used vehicles", re: /\b(no v5c?|no log\s?book|lost (the )?(v5c?|log\s?book)|v62|easy £?25|apply for (a )?(new )?(v5c?|log\s?book)|green slip only|v5 in (the )?post)\b/i, title: "No V5C logbook ('just fill in a £25 V62' excuse)" },
  { id: "meet_away", cat: "paperwork", sev: "critical", weight: 22, costMin: 0, costMax: 0, law: "Our guidance", re: /\b(meet (you )?(at|in)|service station|m\d+ services|supermarket|car park|lay-?by|retail park)\b/i, title: "Viewing away from the seller's address" },
  { id: "selling_for_friend", cat: "curbstoner", sev: "warn", weight: 15, costMin: 0, costMax: 0, law: "DMCCA 2024 (Unfair Commercial Practices)", re: /\b(selling (on behalf of|for) (a |my )?(friend|mate|brother|uncle|cousin|dad|mum|neighbour))\b/i, title: "'Selling for a brother / friend' (could be a hidden dealer)" },
  { id: "hidden_admin_fee", cat: "curbstoner", sev: "warn", weight: 14, costMin: 49, costMax: 199, law: "DMCCA 2024 s.230 (total price)", re: /\b((plus|subject to|excludes?)\s+(a\s+)?((£\d*|\d+)\s*)?(compulsory\s+)?(admin|administration|processing|doc|documentation)\s+fee|mandatory\s+admin\s+fee)\b/i, title: "Possible compulsory admin fee" },
  { id: "rights_strip", cat: "curbstoner", sev: "critical", weight: 22, costMin: 0, costMax: 0, law: "Consumer Rights Act 2015 (ss.19, 22, 31)", re: /\b(sold as seen|trade sale|trade clearance|spares or repair|no warranty (given|implied)|no returns|p\/x welcome|part exchange welcome)\b/i, title: "'Sold as seen' or 'trade sale' wording" },
  { id: "cat_no_pics", cat: "damage", sev: "critical", weight: 26, costMin: 1200, costMax: 3500, law: "MIAFTR Write-off Record (retained)", re: /\b(no (?:before|pre-?repair|damage) (?:pics|photos|pictures)|cat\s?[sncd]\b[^.!?\n]{0,80}\bno (?:pics|photos|pictures)|don'?t have (?:before|damage) (?:pics|photos)|bought it repaired|unrecorded damage|previously cat\s?[sncd]|was (?:a )?cat\s?[sncd])\b/i, title: "Insurance write-off with no proof of the repair" },
  { id: "repaired_high_std", cat: "damage", sev: "warn", weight: 15, costMin: 400, costMax: 1500, law: "DMCCA 2024 Material Omission Check", re: /\b(repaired to (?:a )?(?:very )?high standard|light (?:panel |bumper )?(?:bump|scrape|scuff|tap)|minor cosmetic damage|damage repaired|needs tlc|age-?related marks)\b/i, title: "Unproven repair claim or 'needs TLC'" },
  { id: "cheap_sensor", cat: "mechanical", sev: "critical", weight: 22, costMin: 450, costMax: 1800, law: "MOT risk", re: /(?:(?<![a-z0-9_])£\d+\s?part\b|\b(?:just needs (?:a )?(?:£?\d+\s?)?(?:sensor|switch|fuse|relay)|easy fix|quick fix|cheap fix|mechanic said)\b)/i, title: "The 'just needs a £20 sensor' or 'easy fix' trap" },
  { id: "eml_dpf", cat: "mechanical", sev: "critical", weight: 22, costMin: 500, costMax: 2400, law: "MOT risk (see the MOT inspection manual on GOV.UK)", re: /\b(eml|engine management light|check engine|airbag light|srs light|abs light|dpf (?:light|needs)|doesn'?t affect (?:the )?drive|rattle on cold|wet belt|timing chain|gearbox (?:slight )?(?:hesitation|slipping|judder|jerk|clunk)|mechatronic)\b/i, title: "Warning light on / risk of a big engine or gearbox bill" },
  { id: "aircon_regas", cat: "mechanical", sev: "warn", weight: 12, costMin: 350, costMax: 800, law: "CRA 2015 s.11 if the advert said the aircon works, and s.9 (satisfactory quality) in any case", re: /\b(air\s?con (just )?needs (a )?re-?gas|a\/c needs re-?gas|needs re-?gassing)\b/i, title: "'Aircon just needs a regas'" },
  { id: "mileage_tamper", cat: "mechanical", sev: "critical", weight: 26, costMin: 800, costMax: 2500, law: "DMCCA 2024 s.226 (Misleading Actions)", re: /\b(clocks changed|speedo(meter)? (changed|replaced)|km\s*\/\s*miles|kilometres|mileage (may vary|not guaranteed|discrepancy)|imported from (japan|germany|eu|europe|ireland|usa))\b/i, title: "Mileage may be wrong (changed dials or an imported car)" },
  { id: "one_key_cash", cat: "paperwork", sev: "warn", weight: 10, costMin: 150, costMax: 450, keyCostOnly: true, law: "Our guidance", re: /\b(1 key|one key|only one key|cash (only|preferred)|quick sale|first to see will buy|no time\s?wasters)\b/i, title: "One key, cash only, or pressure to hurry" },
  { id: "pos_fsh", cat: "positive", sev: "positive", weight: -12, costMin: 0, costMax: 0, law: "Positive Signal", re: /\b(full (main dealer |bmw |audi |vw |honda |toyota |ford )?service history|fsh|stamped (service )?book|all invoices|full receipts)\b/i, title: "Good sign: service history with paperwork" },
  { id: "pos_hpi_keys", cat: "positive", sev: "positive", weight: -10, costMin: 0, costMax: 0, law: "Positive Signal", re: /\b(2 (remote )?keys|two keys|matching (michelin|continental|pirelli|goodyear|bridgestone) tyres|zero advisories)\b/i, title: "Good sign: two keys, matching tyres or zero MOT advisories" },
  { id: "pos_home_vin", cat: "positive", sev: "positive", weight: -10, costMin: 0, costMax: 0, law: "Positive Signal", re: /\b(home address|provide (the )?vin|share vin|v5c reference|happy for any inspection)\b/i, title: "Good sign: viewing at home and VIN shared up front" }
];

// Longest advert text we analyse (anything after it is left out); largest request body we read.
export const MAX_TEXT = 5000;
export const MAX_BODY_BYTES = 20480;
export const MAX_MILES = 1000000;
// Minimum text length for a full advert check (very short text gets a warning rather than a reassuring clean bill).
export const MIN_WORDS = 6;
export const MIN_CHARS = 30;
// Score where the "caution" band starts. A critical flag never lets the score fall below it.
const MED_SCORE = 25;

export function looksLikeAdvert(raw) {
  const t = String(raw || "").trim();
  return t.length >= MIN_CHARS && t.split(/\s+/).filter(Boolean).length >= MIN_WORDS;
}

// Number() rather than parseInt/parseFloat, so "1e9" is a billion, not 1. Empty, non-finite or negative gives 0 (ignored).
function toNum(v) {
  if (v === null || v === undefined || typeof v === "boolean" || typeof v === "object") return 0;
  const s = String(v).trim();
  if (!s) return 0;
  const n = Number(s);
  return isFinite(n) && n > 0 ? n : 0;
}

export function evaluatePayload(payload) {
  const text = String(payload.text || "").trim().slice(0, MAX_TEXT);
  const shortTextWarning = !looksLikeAdvert(text);
  let rawScore = 6;
  let costMin = 0, costMax = 0;
  let scamMin = 0, scamMax = 0;
  const vectors = { scam: 0, paperwork: 0, curbstoner: 0, damage: 0, mechanical: 0 };
  const triggeredFlags = [];
  const positiveSignals = [];

  RULES.forEach(function (r) {
    if (r.re.test(text)) {
      rawScore += r.weight;
      if (r.sev === "positive") {
        positiveSignals.push({ id: r.id, title: r.title });
      } else {
        vectors[r.cat] = (vectors[r.cat] || 0) + r.weight;
        const applyCost = !r.keyCostOnly || ONE_KEY_RE.test(text);
        const rCostMin = applyCost ? (r.costMin || 0) : 0;
        const rCostMax = applyCost ? (r.costMax || 0) : 0;
        const rScamMin = r.scamMin || 0;
        const rScamMax = r.scamMax || 0;
        costMin += rCostMin;
        costMax += rCostMax;
        scamMin += rScamMin;
        scamMax += rScamMax;
        const flag = {
          id: r.id,
          category: r.cat,
          severity: r.sev,
          title: r.title,
          statuteOrRule: r.law,
          estCostGbp: [rCostMin, rCostMax]
        };
        if (rScamMax > 0) flag.estScamExposureGbp = [rScamMin, rScamMax];
        triggeredFlags.push(flag);
      }
    }
  });

  const ask = toNum(payload.ask);
  const market = toNum(payload.market);
  const yearNum = toNum(payload.year);
  const year = Number.isInteger(yearNum) ? yearNum : 0;
  const milesNum = Math.round(toNum(payload.miles));
  const miles = milesNum <= MAX_MILES ? milesNum : 0;
  const fuel = String(payload.fuel || "").trim().toLowerCase();
  const seller = String(payload.seller || "").trim().toLowerCase();
  const currentYear = new Date().getFullYear();

  if (ask > 0 && market > 0) {
    const pctUnder = ((market - ask) / market) * 100;
    if (pctUnder >= 30) {
      rawScore += 28;
      vectors.scam += 28;
      // ghost_price flags a suspected ghost-car price anomaly without adding ask to scamMin/scamMax,
      // because estimatedScamExposureGbp tracks upfront deposit/escrow transfer risk only (avoiding double-count).
      triggeredFlags.push({
        id: "ghost_price",
        category: "scam",
        severity: "critical",
        title: "Too-good-to-be-true price (" + Math.round(pctUnder) + "% Below UK Market)",
        statuteOrRule: "Get Safe Online: Auto Fraud",
        estCostGbp: [0, 0]
      });
    } else if (pctUnder >= 18) {
      rawScore += 10;
      vectors.scam += 10;
      triggeredFlags.push({
        id: "discount_price",
        category: "scam",
        severity: "warn",
        title: "Heavily discounted price (" + Math.round(pctUnder) + "% Below Market)",
        statuteOrRule: "Check Write-Off / Major Service",
        estCostGbp: [0, 0]
      });
    }
  }
  if (year >= 1990 && year <= currentYear + 1 && miles > 0) {
    const age = Math.max(1, currentYear - year);
    const avg = Math.round(miles / age);
    if (fuel === "diesel" && age >= 6 && avg < 4500) {
      rawScore += 18;
      vectors.mechanical += 18;
      costMin += 600;
      costMax += 1800;
      triggeredFlags.push({
        id: "diesel_low",
        category: "mechanical",
        severity: "critical",
        title: "Suspiciously low diesel mileage (" + avg.toLocaleString("en-GB") + " miles/yr)",
        statuteOrRule: "Our rule of thumb (under 4,500 miles a year)",
        estCostGbp: [600, 1800]
      });
    } else if (age >= 5 && avg < 2500) {
      rawScore += 12;
      vectors.mechanical += 12;
      triggeredFlags.push({
        id: "low_miles",
        category: "mechanical",
        severity: "warn",
        title: "Unusually low yearly mileage (" + avg.toLocaleString("en-GB") + " miles/yr)",
        statuteOrRule: "Cross-Check Service Stamps",
        estCostGbp: [0, 0]
      });
    }
  }
  if (seller === "private" && (vectors.curbstoner > 0 || /\b(trade|p\/x|part exchange|finance available|delivery available|warranty available)\b/i.test(text))) {
    rawScore += 16;
    vectors.curbstoner += 18;
    triggeredFlags.push({
      id: "curb_clash",
      category: "curbstoner",
      severity: "critical",
      title: "Possible hidden dealer (private advert, dealer wording)",
      statuteOrRule: "DMCCA 2024 (possible disguised trader)",
      estCostGbp: [0, 0]
    });
  }

  // Positive phrases can't pull a critical flag below the caution band (same rule as the website).
  const hasCritical = triggeredFlags.some(function (f) { return f.severity === "critical"; });
  let score = Math.max(0, Math.min(100, rawScore));
  if (hasCritical && score < MED_SCORE) score = MED_SCORE;
  const grade = score >= 60 ? "F" : (score >= MED_SCORE ? "C" : "A");
  const costMid = Math.round((costMin + costMax) / 2);

  return {
    source: "https://caradscanner.co.uk/",
    jurisdiction: "UK (CRA 2015, DMCCA 2024, Sale of Goods Act 1979)",
    riskScore: score,
    grade: grade,
    verdict: grade === "F" ? "HIGH_TEXT_RISK" : (grade === "C" ? "CAUTION_VERIFY_BEFORE_VIEWING" : "LOW_TEXT_RISK"),
    shortTextWarning: shortTextWarning,
    vectorScores: {
      scam: Math.min(100, Math.round(vectors.scam * 2.2)),
      paperwork: Math.min(100, Math.round(vectors.paperwork * 2.2)),
      curbstoner: Math.min(100, Math.round(vectors.curbstoner * 2.2)),
      damage: Math.min(100, Math.round(vectors.damage * 2.2)),
      mechanical: Math.min(100, Math.round(vectors.mechanical * 2.2))
    },
    estimatedRepairCostGbp: [costMin, costMax],
    estimatedHiddenCostGbp: [costMin, costMax],
    estimatedScamExposureGbp: [scamMin, scamMax],
    trueAdjustedCostGbp: ask > 0 ? ask + costMid : null,
    triggeredFlags: triggeredFlags,
    positiveSignals: positiveSignals
  };
}
