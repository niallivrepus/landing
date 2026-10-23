import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { createNostrNip05Middleware } from "../nostr-nip05-middleware";
import { buildNip05Json, lookupNip05, normalizeNip05Name, resolveNip05Env } from "../nostr-nip05-service";

const PK = "f9308a019258c31049344f85f89d5229b531c845836f99b08601f113bce036f9";
const env = resolveNip05Env({ SUPABASE_URL: "https://example.supabase.co", SUPABASE_ANON_KEY: "anon" });

test("name normalisation", () => {
  assert.equal(normalizeNip05Name("Sean"), "sean");
  assert.equal(normalizeNip05Name("a b"), null);
  assert.equal(normalizeNip05Name(""), null);
  assert.equal(normalizeNip05Name("x".repeat(65)), null);
  assert.equal(normalizeNip05Name(null), null);
});

test("NIP-05 JSON shape: names + relays keyed by hex pubkey; invalid pubkey yields empty names", () => {
  assert.deepEqual(buildNip05Json({ username: "sean", pubkey: PK }, ["wss://r"]), {
    names: { sean: PK },
    relays: { [PK]: ["wss://r"] },
  });
  assert.deepEqual(buildNip05Json({ username: "sean", pubkey: "npub1xyz" }, []), { names: {} });
  assert.deepEqual(buildNip05Json(null, []), { names: {} });
});

test("lookup posts only the name with the anon key and maps the row", async () => {
  let seen: { url: string; init: RequestInit } | null = null;
  const fake = (async (url: string, init: RequestInit) => {
    seen = { url, init };
    return new Response(JSON.stringify([{ username: "Sean", pubkey: PK }]), { status: 200 });
  }) as unknown as typeof fetch;
  const out = await lookupNip05("sean", env, fake);
  assert.equal(out.names.sean, PK);
  assert.equal(seen!.url, "https://example.supabase.co/rest/v1/rpc/nostr_nip05_lookup");
  assert.deepEqual(JSON.parse(seen!.init.body as string), { p_name: "sean" });
  assert.equal((seen!.init.headers as Record<string, string>).apikey, "anon");
});

test("lookup: no row (not opted in) and mismatched row both give empty names; upstream error throws", async () => {
  const mk = (body: unknown, status = 200) => (async () => new Response(JSON.stringify(body), { status })) as unknown as typeof fetch;
  assert.deepEqual(await lookupNip05("bob", env, mk([])), { names: {} });
  assert.deepEqual(await lookupNip05("bob", env, mk([{ username: "alice", pubkey: PK }])), { names: {} });
  await assert.rejects(lookupNip05("bob", env, mk({}, 500)));
});

async function withServer(fn: (base: string) => Promise<void>, fetchStub: typeof fetch) {
  const realFetch = globalThis.fetch;
  const mw = createNostrNip05Middleware(env);
  const server = createServer((req, res) => mw(req, res, () => { res.statusCode = 404; res.end("next"); }));
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  globalThis.fetch = ((u: string, i?: RequestInit) => (String(u).startsWith(base) ? realFetch(u, i) : fetchStub(u, i))) as typeof fetch;
  try { await fn(base); } finally { globalThis.fetch = realFetch; server.close(); }
}

test("route: CORS *, JSON, cache headers, hit and miss", async () => {
  const stub = (async (_u: string, init: RequestInit) => {
    const name = JSON.parse(init.body as string).p_name;
    return new Response(JSON.stringify(name === "sean" ? [{ username: "sean", pubkey: PK }] : []), { status: 200 });
  }) as unknown as typeof fetch;
  await withServer(async (base) => {
    const hit = await fetch(`${base}/.well-known/nostr.json?name=Sean`);
    assert.equal(hit.status, 200);
    assert.equal(hit.headers.get("access-control-allow-origin"), "*");
    assert.match(hit.headers.get("content-type") ?? "", /application\/json/);
    assert.match(hit.headers.get("cache-control") ?? "", /max-age=300/);
    assert.equal((await hit.json()).names.sean, PK);
    const miss = await fetch(`${base}/.well-known/nostr.json?name=nobody`);
    assert.deepEqual(await miss.json(), { names: {} });
    const none = await fetch(`${base}/.well-known/nostr.json`);
    assert.deepEqual(await none.json(), { names: {} });
    const pre = await fetch(`${base}/.well-known/nostr.json`, { method: "OPTIONS" });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get("access-control-allow-origin"), "*");
    assert.equal((await fetch(`${base}/other`)).status, 404);
  }, stub);
});

test("route: upstream failure is 503 no-store with CORS", async () => {
  const stub = (async () => new Response("x", { status: 500 })) as unknown as typeof fetch;
  await withServer(async (base) => {
    const r = await fetch(`${base}/.well-known/nostr.json?name=sean`);
    assert.equal(r.status, 503);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(r.headers.get("access-control-allow-origin"), "*");
  }, stub);
});
