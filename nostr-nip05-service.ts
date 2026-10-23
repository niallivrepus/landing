/**
 * NIP-05 (`name@jokuh.com`) lookup for `/.well-known/nostr.json?name=<handle>`.
 *
 * **Owns:** name validation, the anon-callable `nostr_nip05_lookup` RPC call, and the NIP-05 JSON shape.
 * **Privacy:** the RPC returns only (username, pubkey) for accounts that opted in on Settings -> Nostr; nothing else is
 *   readable here and no service-role key is used.
 * **Parity:** app repo `backend/supabase/migrations/20261023160000_nostr_links.sql`, `functions/nostr-link`.
 */
const DEFAULT_SUPABASE_URL = "https://iyrpplpvggsdsubwmudw.supabase.co";
const DEFAULT_SUPABASE_ANON_KEY = "sb_publishable_TV6S_N2Zp2bE6ew3U1LPKg_iiCMMam3";
export const DEFAULT_NIP05_RELAYS = ["wss://relay.damus.io", "wss://nos.lol", "wss://relay.primal.net"];

export type Nip05Env = { supabaseUrl: string; supabaseAnonKey: string; relays: string[] };
export type Nip05Json = { names: Record<string, string>; relays?: Record<string, string[]> };

export function resolveNip05Env(env: Record<string, string | undefined>): Nip05Env {
  const relays = (env.NOSTR_NIP05_RELAYS ?? "")
    .split(",")
    .map((r) => r.trim())
    .filter((r) => /^wss:\/\/[^\s]+$/.test(r));
  return {
    supabaseUrl: (env.VITE_SUPABASE_URL?.trim() || env.SUPABASE_URL?.trim() || DEFAULT_SUPABASE_URL).replace(/\/$/, ""),
    supabaseAnonKey: env.VITE_SUPABASE_ANON_KEY?.trim() || env.SUPABASE_ANON_KEY?.trim() || DEFAULT_SUPABASE_ANON_KEY,
    relays: relays.length ? relays : DEFAULT_NIP05_RELAYS,
  };
}

/** NIP-05 local part charset (a-z0-9-_.), lowercased; null if invalid. */
export function normalizeNip05Name(raw: string | null | undefined): string | null {
  const n = (raw ?? "").trim().toLowerCase();
  return /^[a-z0-9._-]{1,64}$/.test(n) ? n : null;
}

export function buildNip05Json(row: { username: string; pubkey: string } | null, relays: string[]): Nip05Json {
  if (!row || !/^[0-9a-f]{64}$/.test(row.pubkey)) return { names: {} };
  return { names: { [row.username]: row.pubkey }, relays: { [row.pubkey]: relays } };
}

/** Looks up one opted-in handle. Throws on upstream failure (caller answers 503). */
export async function lookupNip05(
  name: string,
  env: Nip05Env,
  fetchImpl: typeof fetch = fetch,
): Promise<Nip05Json> {
  const res = await fetchImpl(`${env.supabaseUrl}/rest/v1/rpc/nostr_nip05_lookup`, {
    method: "POST",
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${env.supabaseAnonKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_name: name }),
  });
  if (!res.ok) throw new Error(`nostr_nip05_lookup ${res.status}`);
  const rows = (await res.json()) as Array<{ username?: string; pubkey?: string }>;
  const row = Array.isArray(rows) ? rows[0] : null;
  if (!row?.username || !row.pubkey || row.username.toLowerCase() !== name) return buildNip05Json(null, env.relays);
  return buildNip05Json({ username: row.username.toLowerCase(), pubkey: row.pubkey }, env.relays);
}
