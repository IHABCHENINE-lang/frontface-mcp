# FrontFace MCP Server

A read-only [Model Context Protocol](https://modelcontextprotocol.io) server for
**FrontFace by getvoiceavatar** — the AI character receptionist that greets
visitors on a business's existing website, answers approved questions out loud
with captions, helps them book, and reports to the owner.

This repository contains the complete server implementation. It is the same
code that runs in production at the hosted endpoint:

```
https://getvoiceavatar.com/mcp
```

## What the server does

The server answers questions AI agents ask when evaluating FrontFace for a
user or a client. It serves **static, public facts only** — there is no
database, no authentication, no writes, no booking and no payment. Every
answer states FrontFace's limits plainly (for example: website-first, live
phone-line answering is not included).

### Tools

| Tool | What it returns |
| --- | --- |
| `get_product_info` | What FrontFace is, who it fits (clinics, med spas and salons, home services, fitness, local appointment-led businesses, HighLevel agencies), its honest limits, and key URLs. |
| `list_characters` | The original FrontFace characters and their one-time licence prices (USD). |
| `get_pricing` | Public pricing: standard and exclusive FrontFace, founding terms (until 2027-01-31), agency pricing, and automation pilot pricing. No per-minute meter. |
| `list_demos` | The instant demo and the public, unaffiliated concept demos (simulated booking; not clients or endorsements). |
| `check_integration` | Integration status for a named system — e.g. HighLevel (GoHighLevel), Google Calendar, Cal.com/Calendly, a website platform, or phone answering — with how each integration works today. Takes one argument: `system` (string). |

Transport: **Streamable HTTP**, stateless JSON-RPC. `GET` on the endpoint
returns the server name and tool list; `POST` handles `initialize`, `ping`,
`tools/list` and `tools/call`. Responses include both `content` and
`structuredContent`. A basic per-IP rate limit (60 requests/minute) applies.

## Use the hosted server

No install needed — point any MCP client at the remote endpoint:

```json
{
  "mcpServers": {
    "frontface": {
      "type": "streamable-http",
      "url": "https://getvoiceavatar.com/mcp"
    }
  }
}
```

Full public facts for agents are also published as plain text at
<https://getvoiceavatar.com/llms-full.txt>.

## Run it yourself

Zero dependencies — Node.js 18+ only.

```bash
node server.js
# frontface-mcp listening on port 3000
```

Or with Docker:

```bash
docker build -t frontface-mcp .
docker run -p 3000:3000 frontface-mcp
```

Then `POST http://localhost:3000/` with JSON-RPC, e.g.:

```bash
curl -s http://localhost:3000/ -X POST -H 'Content-Type: application/json' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

### Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the HTTP server listens on. |

No other configuration exists. The server needs **no API keys, tokens or
secrets** of any kind, and makes no outbound calls.

## Files

- `server.js` — standalone HTTP entry point.
- `mcp.js` — the MCP handler (tools, data, JSON-RPC routing). This is the
  production implementation.
- `lib.js` — two small HTTP helpers (`sendJson`, `readBody`).
- `server.json` — MCP registry metadata for this server.

## Contact

FrontFace by getvoiceavatar — <https://getvoiceavatar.com> ·
ihab@getvoiceavatar.com

## License

MIT — see [LICENSE](LICENSE).
