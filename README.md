# CarAdScanner MCP server: UK used car advert scam checker for AI assistants

[![mcptry](https://mcptry.com/badge/uk.co.caradscanner/advert-scanner)](https://mcptry.com/servers/uk.co.caradscanner/advert-scanner)

A free, remote [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server that lets Claude, Cursor, VS Code and other AI assistants check the wording of a UK used car advert for scam and risk signs. It runs the same 21 fixed checks as the free [CarAdScanner used car advert checker](https://caradscanner.co.uk/): deposit requests before a viewing, 'seller abroad' and courier stories, a missing V5C logbook, viewings away from the seller's home, dealers posing as private sellers, 'sold as seen' wording, warning lights and mileage doubts.

- **Endpoint:** `https://caradscanner.co.uk/mcp` (Streamable HTTP, stateless)
- **Cost:** free, no API key, no sign-up (fair-use rate limit)
- **Privacy:** inputs are processed in memory and not stored or logged
- **Registry name:** `uk.co.caradscanner/advert-scanner`
- **Licence:** MIT

## Quick start

No install needed: point your MCP client at the hosted endpoint.

**Claude Code**

```bash
claude mcp add --transport http caradscanner https://caradscanner.co.uk/mcp
```

**Claude (web, desktop and mobile apps):** add a custom connector with the URL `https://caradscanner.co.uk/mcp`.

**Cursor** (`~/.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "caradscanner": {
      "url": "https://caradscanner.co.uk/mcp"
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "caradscanner": {
      "type": "http",
      "url": "https://caradscanner.co.uk/mcp"
    }
  }
}
```

Any other MCP client that supports the Streamable HTTP transport can use the same URL. Step-by-step instructions are on the [CarAdScanner MCP server setup guide](https://caradscanner.co.uk/mcp-server/).

## Tools

| Tool | What it does | Inputs |
| --- | --- | --- |
| `scan_car_advert` | Scores an advert from 0 to 100 (grade A, C or F), lists each warning sign with the UK law or guidance behind it (Consumer Rights Act 2015, DMCCA 2024, DVLA guidance), estimates hidden repair costs in GBP, and reports potential scam exposure separately. | `advertText` (required), `askingPrice`, `marketValue`, `year`, `mileage`, `fuel`, `sellerType` |

All tools are read-only and idempotent, make no network calls and return both text and `structuredContent`.

## Example prompts

- Is this Facebook Marketplace car advert a scam? *(paste the advert)*
- The seller wants a GBP 500 deposit by bank transfer before I can view the car. Check the advert.
- Which of these two adverts for a 2018 Ford Focus is the safer buy?

## Example

Request:

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "scan_car_advert",
    "arguments": {
      "advertText": "2018 BMW 320d, no V5 (easy V62). Deposit to hold by bank transfer, courier delivery as I'm working abroad.",
      "askingPrice": 6000,
      "marketValue": 13500
    }
  }
}
```

Shortened result:

```json
{
  "riskScore": 100,
  "grade": "F",
  "verdict": "HIGH_TEXT_RISK",
  "flags": [
    {
      "id": "deposit_scam",
      "severity": "critical",
      "title": "Asks for a deposit before you have seen the car",
      "statuteOrRule": "Fraud Act 2006 / Report Fraud",
      "estCostGbp": [0, 0],
      "estScamExposureGbp": [250, 2500]
    },
    {
      "id": "escrow_shipping",
      "severity": "critical",
      "title": "'Seller abroad', delivery firm or 'escrow' story",
      "statuteOrRule": "Fraud Act 2006 (escrow and ghost-car scams)",
      "estCostGbp": [0, 0],
      "estScamExposureGbp": [1500, 10000]
    }
  ],
  "estimatedRepairCostGbp": [0, 0],
  "estimatedScamExposureGbp": [1750, 12500]
}
```

Try it with curl:

```bash
curl -s https://caradscanner.co.uk/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc": "2.0", "id": 1, "method": "tools/list"}'
```

## Limits

It reads the advert text only. It does not look the car up anywhere, so it is not a vehicle history check, and a low score is not proof that a car or seller is genuine.

## Run your own copy

The server is a single Cloudflare Worker with no dependencies.

```bash
git clone https://github.com/markkirby125/caradscanner-mcp.git
cd caradscanner-mcp
npm test            # runs the tests in Node 18+
npx wrangler dev    # local server at http://localhost:8787/mcp
npx wrangler deploy # deploy to your own Cloudflare account
```

## How it works

- `src/mcp-server.js`: a small, dependency-free MCP server for the Streamable HTTP transport (initialize, ping, tools/list, tools/call; protocol versions 2024-11-05 to 2025-11-25).
- `src/tools.js`: tool definitions and input schemas.
- `src/scan-core.js`: the checks themselves, shared with [CarAdScanner used car advert checker](https://caradscanner.co.uk/).
- `server.json`: the listing for the official [MCP Registry](https://registry.modelcontextprotocol.io/).

## About

Built and run by Paul Kirby, a UK sole trader in Ascot, Berkshire, as part of [CarAdScanner UK](https://caradscanner.co.uk/). See also the guide to [how to spot a fake car dealer website](https://caradscanner.co.uk/fake-car-dealer-websites/). Corrections and issues are welcome on GitHub.

This project is independent and is not affiliated with DVLA, GOV.UK, the ABI or any AI tool vendor. Results are guidance, not legal, financial or insurance advice.
