import { site } from "$content/site";
import { mcpUrl } from "$lib/agent/knowledge";
import type { RequestHandler } from "./$types";

// Runs as a Cloudflare function, like /mcp, so it goes away with features.mcp.
export const prerender = false;

// RFC 9727 API catalog. The only API here is the MCP server; its machine-readable
// description is the MCP Server Card, not an OpenAPI document.
export const GET: RequestHandler = () => {
  if (!site.features.mcp) return new Response("Not Found", { status: 404 });
  const catalog = {
    linkset: [
      {
        anchor: mcpUrl,
        "service-desc": [
          {
            href: `${site.url}/.well-known/mcp/server-card.json`,
            type: "application/json",
          },
        ],
        "service-doc": [{ href: `${site.url}/llms.txt`, type: "text/markdown" }],
      },
    ],
  };
  return new Response(JSON.stringify(catalog, null, 2), {
    headers: {
      "content-type": 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      "access-control-allow-origin": "*",
    },
  });
};
