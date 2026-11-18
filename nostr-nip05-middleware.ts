import type { ServerResponse } from "node:http";
import type { Connect } from "vite";
import { lookupNip05, normalizeNip05Name, resolveNip05Env, type Nip05Env } from "./nostr-nip05-service";

const CORS: Record<string, string> = {
  // NIP-05 requires browsers on any origin to be able to fetch this document.
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

function send(res: ServerResponse, status: number, body: unknown, cache: string, head = false) {
  res.statusCode = status;
  for (const [k, v] of Object.entries(CORS)) res.setHeader(k, v);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", cache);
  res.end(head ? undefined : JSON.stringify(body));
}

/**
 * GET `/.well-known/nostr.json?name=<handle>` (NIP-05). Answers on every host (apex and www) with no redirect,
 * because NIP-05 clients must not follow redirects. Registered before the static/canonical-host middleware.
 */
export function createNostrNip05Middleware(env?: Nip05Env): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    if (url.pathname !== "/.well-known/nostr.json") return next();
    const out = res as ServerResponse;
    if (req.method === "OPTIONS") {
      send(out, 204, undefined, "public, max-age=86400");
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      send(out, 405, { names: {} }, "no-store");
      return;
    }
    const head = req.method === "HEAD";
    const name = normalizeNip05Name(url.searchParams.get("name"));
    if (!name) {
      send(out, 200, { names: {} }, "public, max-age=300", head);
      return;
    }
    try {
      const json = await lookupNip05(name, env ?? resolveNip05Env({}));
      const found = Object.keys(json.names).length > 0;
      // Short cache so an opt-out or unlink propagates quickly; misses cached briefly too.
      send(out, 200, json, found ? "public, max-age=300, s-maxage=300" : "public, max-age=60, s-maxage=60", head);
    } catch {
      send(out, 503, { names: {} }, "no-store", head);
    }
  };
}
