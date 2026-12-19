// Runs the worker in Node (18+) without a network: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

const rpc = (body) => worker.fetch(new Request("https://example.test/mcp", {
  method: "POST",
  headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" },
  body: JSON.stringify(body)
}));

const callTool = async (args) => {
  const res = await rpc({ jsonrpc: "2.0", id: 10, method: "tools/call", params: { name: "scan_car_advert", arguments: args } });
  return { status: res.status, json: await res.json() };
};

test("initialize returns server info", async () => {
  const r = await (await rpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } } })).json();
  assert.equal(r.result.serverInfo.name, "uk.co.caradscanner/advert-scanner");
});

test("tools/list returns the tools with dynamic year max", async () => {
  const r = await (await rpc({ jsonrpc: "2.0", id: 2, method: "tools/list" })).json();
  assert.deepEqual(r.result.tools.map((t) => t.name).sort(), ["scan_car_advert"]);
  assert.equal(r.result.tools[0].inputSchema.properties.year.maximum, new Date().getFullYear() + 1);
});

test("scam exposure is separated from repair estimates", async () => {
  const { json } = await callTool({
    advertText: "2018 BMW 320d, no V5 (easy V62). Deposit to hold by bank transfer, courier delivery as I'm working abroad.",
    askingPrice: 6000,
    marketValue: 13500
  });
  assert.equal(json.result.isError, undefined);
  const sc = json.result.structuredContent;
  assert.deepEqual(sc.estimatedRepairCostGbp, [0, 0]);
  assert.deepEqual(sc.estimatedHiddenCostGbp, [0, 0]);
  assert.deepEqual(sc.estimatedScamExposureGbp, [1750, 12500]);
  assert.equal(sc.trueAdjustedCostGbp, 6000);
});

test("pound-sign deposit and cheap-part regexes match without word-boundary failure", async () => {
  const dep = (await callTool({ advertText: "2016 Fiesta for sale, send a £150 deposit to secure it today." })).json.result.structuredContent;
  assert.ok(dep.flags.some((f) => f.id === "deposit_scam"));
  assert.deepEqual(dep.estimatedScamExposureGbp, [250, 2500]);
  assert.deepEqual(dep.estimatedRepairCostGbp, [0, 0]);

  const bt = (await callTool({ advertText: "2018 BMW 320d, take £250 bank transfer deposit today." })).json.result.structuredContent;
  assert.ok(bt.flags.some((f) => f.id === "deposit_scam"));

  const part = (await callTool({ advertText: "2015 Focus runs okay, needs a £20 part from eBay." })).json.result.structuredContent;
  assert.ok(part.flags.some((f) => f.id === "cheap_sensor"));
  assert.deepEqual(part.estimatedRepairCostGbp, [450, 1800]);
});

test("browser parity rules: discount_price, low_miles, warranty available, km / miles, gearbox, needs TLC, no pics", async () => {
  const disc = (await callTool({ advertText: "2019 Ford Focus Titanium 5dr hatchback clean car.", askingPrice: 8000, marketValue: 10000 })).json.result.structuredContent;
  assert.ok(disc.flags.some((f) => f.id === "discount_price"));

  const low = (await callTool({ advertText: "2018 Honda Jazz petrol 5dr hatchback clean car.", year: 2018, mileage: 10000, fuel: "Petrol" })).json.result.structuredContent;
  assert.ok(low.flags.some((f) => f.id === "low_miles"));

  const diesel = (await callTool({ advertText: "2018 BMW 320d M Sport diesel saloon clean car.", year: 2018, mileage: 25000, fuel: "Diesel" })).json.result.structuredContent;
  assert.ok(diesel.flags.some((f) => f.id === "diesel_low"));

  const curb = (await callTool({ advertText: "2019 VW Golf SE clean hatchback, warranty available.", sellerType: "Private" })).json.result.structuredContent;
  assert.ok(curb.flags.some((f) => f.id === "curb_clash"));

  const phrases = (await callTool({ advertText: "Cat S light panel bump, no pics. Imported, mileage in km / miles. Needs TLC. Gearbox slight hesitation when cold." })).json.result.structuredContent;
  const ids = phrases.flags.map((f) => f.id);
  assert.ok(ids.includes("cat_no_pics"));
  assert.ok(ids.includes("mileage_tamper"));
  assert.ok(ids.includes("repaired_high_std"));
  assert.ok(ids.includes("eml_dpf"));

  const benignNoPics = (await callTool({ advertText: "2018 Ford Fiesta Titanium, clean bodywork, no photos of the boot yet, message me to view." })).json.result.structuredContent;
  assert.equal(benignNoPics.flags.some((f) => f.id === "cat_no_pics"), false);
});

test("one_key_cash only adds spare-key cost when one key is mentioned", async () => {
  const rushOnly = (await callTool({ advertText: "2018 Ford Fiesta Titanium, quick sale needed, cash preferred, no time wasters." })).json.result.structuredContent;
  assert.ok(rushOnly.flags.some((f) => f.id === "one_key_cash"));
  assert.deepEqual(rushOnly.estimatedRepairCostGbp, [0, 0]);

  const withKey = (await callTool({ advertText: "2018 Ford Fiesta Titanium, 1 key only, quick sale needed." })).json.result.structuredContent;
  assert.deepEqual(withKey.estimatedRepairCostGbp, [150, 450]);
});

test("HPI clear does not award a risk-reducing positive signal", async () => {
  const r = (await callTool({ advertText: "2018 Ford Fiesta Titanium 5dr hatchback, HPI clear, clean interior." })).json.result.structuredContent;
  assert.equal(r.positiveSignals.length, 0);
});

test("short text sets shortTextWarning and schema bounds reject invalid arguments", async () => {
  const short = (await callTool({ advertText: "hello" })).json.result.structuredContent;
  assert.equal(short.shortTextWarning, true);

  const badPrice = (await callTool({ advertText: "2018 Ford Fiesta clean hatchback.", askingPrice: -50 })).json;
  assert.equal(badPrice.result.isError, true);

  const badYear = (await callTool({ advertText: "2018 Ford Fiesta clean hatchback.", year: 1950 })).json;
  assert.equal(badYear.result.isError, true);

  const badFuel = (await callTool({ advertText: "2018 Ford Fiesta clean hatchback.", fuel: "rocket" })).json;
  assert.equal(badFuel.result.isError, true);
});

test("JSON-RPC notifications return 202 and malformed batch items return -32600", async () => {
  const notif = await rpc({ jsonrpc: "2.0", method: "tools/list" });
  assert.equal(notif.status, 202);

  const clientResp = await rpc({ id: 9, result: {} });
  assert.equal(clientResp.status, 202);

  const batchRes = await rpc([{ bad: true }, { jsonrpc: "2.0", id: 5, method: "ping" }]);
  assert.equal(batchRes.status, 200);
  const batch = await batchRes.json();
  assert.equal(batch.length, 2);
  assert.equal(batch[0].error.code, -32600);
  assert.equal(batch[1].id, 5);
});

test("GET is not allowed", async () => {
  const r = await worker.fetch(new Request("https://example.test/mcp"));
  assert.equal(r.status, 405);
});
