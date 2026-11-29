// Link headers on the home page (RFC 8288) point agents at the
// machine-readable files without parsing HTML. Added in the worker because
// Pages' _headers file does not apply to responses from it.

type Worker<Env> = {
  fetch: (request: Request, env: Env, ctx: unknown) => Promise<Response>;
};

export function homeLinks(features: { mcp: boolean }): string {
  const links = [`</llms.txt>; rel="describedby"; type="text/markdown"`];
  if (features.mcp) {
    links.unshift(`</.well-known/api-catalog>; rel="api-catalog"`);
  }
  return links.join(", ");
}

export function withHomeLinks<Env>(worker: Worker<Env>, link: string): Worker<Env> {
  return {
    async fetch(request, env, ctx) {
      const response = await worker.fetch(request, env, ctx);
      if (new URL(request.url).pathname !== "/") return response;
      const headers = new Headers(response.headers);
      headers.append("link", link);
      return new Response(response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    },
  };
}
