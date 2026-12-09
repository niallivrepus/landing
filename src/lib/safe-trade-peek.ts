/**
 * **Purpose:** Read side of the Safe trade invite page (`/trade/<id>#k=<invite code>`): asks Supabase what the trade
 * is so someone who may not have Jokuh yet can see it before they sign up.
 * **Connects to:** jokuh-live `public.safe_trade_peek(trade_id uuid, invite_token text)` (anon may execute),
 * `pages/SafeTradePage.tsx`. Same direct browser call and public key as `landing-oo-chat-client.ts` and
 * `tools/server-jobs.ts`.
 * **Privacy:** the invite code lives in the URL fragment, so our own server never sees it. It goes to Supabase in a
 * POST body only: never in a query string, never logged. Anything that goes wrong reads as "not available".
 */

const SUPABASE_URL = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) || "https://iyrpplpvggsdsubwmudw.supabase.co"
).replace(/\/$/, "");
const SUPABASE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || "sb_publishable_TV6S_N2Zp2bE6ew3U1LPKg_iiCMMam3";

export const SAFE_TRADE_PEEK_URL = `${SUPABASE_URL}/rest/v1/rpc/safe_trade_peek`;

export type SafeTradeSeller = {
  username: string;
  /** The server falls back to the username when the seller has no display name. */
  displayName: string;
  /** Object path in the `identity-photos` bucket, or null when there is no photo. */
  photoPath: string | null;
  /** The seller shows a masked photo in the app. This site has no masked render, so the page shows their initial. */
  photoMasked: boolean;
};

export type SafeTradePeek =
  | { available: false }
  | {
      available: true;
      kind: "thing" | "job";
      title: string;
      checklist: string[];
      revisions: number;
      amount: number;
      currency: string;
      dueAt: string;
      seller: SafeTradeSeller;
    };

const NOT_AVAILABLE: SafeTradePeek = { available: false };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** PostgREST answers a malformed uuid with HTTP 400, so the page checks the id before it calls. */
export function isTradeId(value: string | undefined | null): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** **Returns** the invite code from a `#k=<code>` fragment, or null. Read in the browser only. */
export function inviteTokenFromHash(hash: string): string | null {
  const match = /(?:^|&)k=([^&]*)/.exec(hash.replace(/^#/, ""));
  if (!match?.[1]) return null;
  try {
    return decodeURIComponent(match[1]) || null;
  } catch {
    return null;
  }
}

/** The app's own link for a trade. The code rides as `k`, which the app reads on open. */
export function safeTradeAppLink(tradeId: string, token: string): string {
  return `jokuh://trade/${tradeId}?k=${encodeURIComponent(token)}`;
}

function encodeObjectPath(path: string): string {
  return path
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
}

/**
 * **Returns** the URLs to try for a seller photo, in order: the bucket's public object URL, then the
 * `public-identity-avatar` edge function the site's profile and Blurbs avatars use (`public-storage-sign-service.ts`).
 */
export function sellerPhotoUrls(photoPath: string | null): string[] {
  const path = photoPath?.trim();
  if (!path) return [];
  if (path.startsWith("https://")) return [path];
  return [
    `${SUPABASE_URL}/storage/v1/object/public/identity-photos/${encodeObjectPath(path)}`,
    `${SUPABASE_URL}/functions/v1/public-identity-avatar?path=${encodeURIComponent(path)}`,
  ];
}

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** **Returns** the page's view of an RPC answer. Anything that is not a complete, available trade is "not available". */
export function parseSafeTradePeek(raw: unknown): SafeTradePeek {
  if (!raw || typeof raw !== "object") return NOT_AVAILABLE;
  const row = raw as Record<string, unknown>;
  if (row.available !== true) return NOT_AVAILABLE;

  const seller = (row.seller && typeof row.seller === "object" ? row.seller : {}) as Record<string, unknown>;
  const username = text(seller.username);
  const title = text(row.title);
  const amount = typeof row.amount === "number" ? row.amount : Number(row.amount);
  const dueAt = text(row.due_at);
  if (!username || !title || !Number.isFinite(amount) || !dueAt || Number.isNaN(Date.parse(dueAt))) {
    return NOT_AVAILABLE;
  }

  const revisions = typeof row.revisions === "number" ? row.revisions : Number(row.revisions);
  return {
    available: true,
    kind: row.kind === "job" ? "job" : "thing",
    title,
    checklist: Array.isArray(row.checklist) ? row.checklist.map(text).filter(Boolean) : [],
    revisions: Number.isFinite(revisions) && revisions > 0 ? Math.floor(revisions) : 0,
    amount,
    currency: text(row.currency) || "TEST",
    dueAt,
    seller: {
      username,
      displayName: text(seller.display_name) || username,
      photoPath: text(seller.identity_photo_path) || null,
      photoMasked: seller.identity_photo_masked === true,
    },
  };
}

/**
 * Local viewing only (`vite` dev server, dropped from the production bundle): open
 * `/trade/00000000-0000-4000-8000-000000000001#k=mock` for the invite, `#k=mock-job` for a job with no checklist and
 * a seller with no display name, `#k=mock-gone` for the not available state, `#k=mock-slow` to see the skeleton.
 */
export const SAFE_TRADE_MOCK_ID = "00000000-0000-4000-8000-000000000001";

export const SAFE_TRADE_MOCK_RESPONSE = {
  available: true,
  kind: "thing",
  title: "Film camera with the 50mm lens",
  checklist: ["Camera body and lens", "Strap and lens cap", "Shipped in a padded box"],
  revisions: 0,
  amount: 250,
  currency: "TEST",
  due_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
  seller: { username: "maya", display_name: "Maya Lin", identity_photo_path: null, identity_photo_masked: false },
};

const SAFE_TRADE_MOCK_JOB_RESPONSE = {
  available: true,
  kind: "job",
  title: "Logo for the bakery",
  checklist: [],
  revisions: 2,
  amount: 400,
  currency: "TEST",
  due_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  seller: { username: "theo", display_name: "theo", identity_photo_path: null, identity_photo_masked: false },
};

async function mockPeek(token: string): Promise<SafeTradePeek> {
  if (token === "mock-slow") await new Promise((resolve) => setTimeout(resolve, 2500));
  if (token === "mock-gone") return NOT_AVAILABLE;
  return parseSafeTradePeek(token === "mock-job" ? SAFE_TRADE_MOCK_JOB_RESPONSE : SAFE_TRADE_MOCK_RESPONSE);
}

/**
 * **Calls** `safe_trade_peek` as anon. **Inputs:** the trade id from the path and the invite code from the fragment.
 * **Outputs:** the trade, or `{ available: false }` for a bad id, a missing code, a failed call or a "no" answer.
 */
export async function peekSafeTrade(
  tradeId: string | undefined,
  token: string | null,
  signal?: AbortSignal,
): Promise<SafeTradePeek> {
  if (!isTradeId(tradeId) || !token) return NOT_AVAILABLE;
  if (import.meta.env.DEV && tradeId === SAFE_TRADE_MOCK_ID && token.startsWith("mock")) return mockPeek(token);

  try {
    const response = await fetch(SAFE_TRADE_PEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        apikey: SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ trade_id: tradeId.toLowerCase(), invite_token: token }),
      cache: "no-store",
      referrerPolicy: "no-referrer",
      signal,
    });
    if (!response.ok) return NOT_AVAILABLE;
    return parseSafeTradePeek(await response.json());
  } catch {
    return NOT_AVAILABLE;
  }
}
