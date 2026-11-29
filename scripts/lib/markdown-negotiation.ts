// Markdown for agents: a request with `Accept: text/markdown` gets the
// markdown twin of a page; browsers keep getting HTML. Every page is
// prerendered, and the SvelteKit worker serves prerendered files before any
// hook runs, so this wraps the built worker instead (see wrap-worker.ts).

type Env = { ASSETS: { fetch: (request: Request) => Promise<Response> } };
type Worker = {
  fetch: (request: Request, env: Env, ctx: unknown) => Promise<Response>;
};

// The prerendered markdown file for a page, or null when it has none.
export function markdownAssetPath(pathname: string): string | null {
  if (pathname === "/") return "/llms.txt";
  const post = /^\/blog\/([a-z0-9-]+)\/?$/.exec(pathname);
  return post ? `/blog/${post[1]}.md` : null;
}

export const wantsMarkdown = (accept: string | null) =>
  /\btext\/markdown\b/i.test(accept ?? "");

// A rough count, for the `x-markdown-tokens` header agents use to budget context.
export const estimateTokens = (text: string) => Math.ceil(text.length / 4);

export function withMarkdownNegotiation(worker: Worker): Worker {
  return {
    async fetch(request, env, ctx) {
      const { pathname } = new URL(request.url);
      const asset = markdownAssetPath(pathname);
      const readable = request.method === "GET" || request.method === "HEAD";
      if (!asset || !readable) return worker.fetch(request, env, ctx);

      if (wantsMarkdown(request.headers.get("accept"))) {
        const file = await env.ASSETS.fetch(
          new Request(new URL(asset, request.url), request),
        );
        if (file.ok) {
          const text = await file.text();
          const headers = new Headers(file.headers);
          // Pages types files by extension, so llms.txt would say text/plain.
          headers.set("content-type", "text/markdown; charset=utf-8");
          headers.set("x-markdown-tokens", String(estimateTokens(text)));
          headers.append("vary", "Accept");
          headers.delete("content-length");
          const body = request.method === "HEAD" ? null : text;
          return new Response(body, { status: 200, headers });
        }
      }

      const page = await worker.fetch(request, env, ctx);
      const headers = new Headers(page.headers);
      headers.append("vary", "Accept");
      return new Response(page.body, {
        status: page.status,
        statusText: page.statusText,
        headers,
      });
    },
  };
}
