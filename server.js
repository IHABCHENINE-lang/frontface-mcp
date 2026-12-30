// Standalone HTTP entry point for the FrontFace MCP server.
//
// The MCP handler itself lives in mcp.js — the same code that runs in
// production at https://getvoiceavatar.com/mcp. This file only adapts
// it to a plain Node.js HTTP server so the server can be self-hosted
// or run in a container.
//
// Configuration: PORT (default 3000). No other configuration, no
// environment variables, no secrets — the server serves static,
// public, read-only facts only.
const http = require("http");
const handler = require("./mcp");

const port = Number(process.env.PORT || 3000);

const server = http.createServer((req, res) => {
  // The handler answers on any path (production rewrites /mcp to it),
  // so self-hosted installs work behind any proxy or mount point.
  Promise.resolve(handler(req, res)).catch((err) => {
    console.error(err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "internal error" }));
    }
  });
});

server.listen(port, () => {
  console.log(`frontface-mcp listening on port ${port}`);
});
