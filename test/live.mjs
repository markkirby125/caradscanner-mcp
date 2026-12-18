// Checks the hosted endpoint end to end: node test/live.mjs [url]
const url = process.argv[2] || "https://caradscanner.co.uk/mcp";
let id = 0;
async function rpc(method, params) {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params }) });
  if (r.status !== 200) throw new Error(method + " HTTP " + r.status);
  const j = await r.json();
  if (j.error) throw new Error(method + " " + JSON.stringify(j.error));
  return j.result;
}
const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "live-check", version: "1" } });
console.log("server:", init.serverInfo.name, init.serverInfo.version, "protocol:", init.protocolVersion);
const tools = (await rpc("tools/list")).tools.map((t) => t.name);
console.log("tools:", tools.join(", "));
const res = await rpc("tools/call", {"name": "scan_car_advert", "arguments": {"advertText": "2018 BMW 320d, no V5 (easy V62). Deposit to hold by bank transfer, courier delivery as I'm working abroad.", "askingPrice": 6000, "marketValue": 13500}});
if (res.isError || !res.structuredContent) throw new Error("tool call failed: " + JSON.stringify(res).slice(0, 300));
console.log("tool call ok:", JSON.stringify(res.structuredContent).slice(0, 200));
