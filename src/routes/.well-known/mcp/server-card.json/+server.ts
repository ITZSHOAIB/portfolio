import { site } from "$content/site";
import { serverCard } from "$lib/agent/mcp";
import type { RequestHandler } from "./$types";

// Runs as a Cloudflare function, like /mcp, so it goes away with features.mcp.
export const prerender = false;

export const GET: RequestHandler = () => {
  if (!site.features.mcp) return new Response("Not Found", { status: 404 });
  return new Response(JSON.stringify(serverCard(), null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": "*",
    },
  });
};
