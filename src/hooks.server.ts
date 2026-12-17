import { redirect, type Handle } from "@sveltejs/kit";
import { redirects } from "$lib/content/redirects";

// Requests that reach the worker skip Cloudflare's _redirects file, so apply the list here.
export const handle: Handle = ({ event, resolve }) => {
  const path = event.url.pathname.replace(/\/$/, "") || "/";
  const target = redirects.get(path);
  if (target) redirect(target.status as 301 | 302 | 307 | 308, target.to);
  return resolve(event);
};
