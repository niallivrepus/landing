/**
 * **Purpose:** Per-route SEO / social meta (title, description, og image) for the marketing site.
 * **Connects to:** `hooks/useDocumentTitle.ts` (client: description, canonical, og/twitter tags after navigation) and
 * `server/static-middleware.ts` (server: the same tags written into `index.html` before it is sent, so link
 * previews and crawlers that do not run JS see the right page). Keep titles equal to each page's
 * `useDocumentTitle(...)`. Pure data: no `import.meta.env`, no browser APIs (the Node server bundles this file).
 * **Copy rules:** same as the pages (OO is intelligence, E2EE claimed for direct messages only, no em or en dashes).
 */
import { SITE_DOCUMENT_TITLE, SITE_PRODUCT_SENTENCE } from "./landing-hero-copy";

export const SITE_ORIGIN = "https://www.jokuh.com";
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-default.png`;

export type RouteMeta = {
  title: string;
  description: string;
  /** Absolute og:image URL. Defaults to `DEFAULT_OG_IMAGE`. */
  image?: string;
};

export const ROUTE_META: Record<string, RouteMeta> = {
  "/": { title: SITE_DOCUMENT_TITLE, description: SITE_PRODUCT_SENTENCE },
  "/download": {
    title: "Download Jokuh",
    description:
      "Download Jokuh for Mac, join the iPhone and iPad beta on TestFlight, or open it in your browser on Windows and Linux.",
  },
  "/spine": {
    title: "Spine · Jokuh",
    description:
      "Spine keeps your calls, notes, plans and moments on one timeline, with a short brief from OO each morning.",
  },
  "/blurbs": {
    title: "Blurbs · Jokuh",
    description:
      "Post a photo, a video, a thought or a story to the whole world, your group of friends, or one person.",
  },
  "/messages": {
    title: "Texts · Jokuh",
    description:
      "End-to-end encrypted direct messages with voice notes, GIFs and photos, and OO right in the thread.",
  },
  "/calls": {
    title: "Calls · Jokuh",
    description:
      "Voice and video calls with live captions, translation, meeting links, and call notes saved to your Spine.",
  },
  "/profile": {
    title: "Profile · Jokuh",
    description: "One page that is you: your photo, your handle, and pods for music, photos, links and bookings.",
  },
  "/pricing": { title: "Pricing · Jokuh", description: "Plans and pricing for Jokuh." },
  "/privacy": {
    title: "Privacy Policy · Jokuh",
    description: "How Jokuh collects, uses, shares and protects your information.",
  },
  "/terms": { title: "Terms of Service · Jokuh", description: "The terms that govern your use of Jokuh." },
  "/security": {
    title: "Security · Jokuh",
    description: "What Jokuh encrypts end to end, what it doesn't, and what OO can see.",
  },
  "/defense": {
    title: "Defense · Jokuh",
    description:
      "Jokuh for defense teams: encrypted direct messages, passkey sign-in, and a private workspace with OO. What's built today and what's on our roadmap.",
    image: `${SITE_ORIGIN}/defense/assets/defense-og-1200x630.png`,
  },
  "/support": { title: "Support · Jokuh", description: "Get help with Jokuh on Mac, iPhone, iPad and the web." },
  "/contact": {
    title: "Contact sales · Jokuh",
    description: "Talk to the Jokuh team about partnerships, pilots and business use.",
  },
  "/about": {
    title: "About Jokuh",
    description: "About Jokuh, the company building one private app for your calls, texts, memories and money.",
  },
  "/agents": { title: "Agents · Jokuh", description: "Jokuh agents take on tasks for you and ask before they act." },
  "/news": {
    title: "News & Insights | Jokuh",
    description: "Explore The Offline OS, learn how to message without internet and see how event crews can test nearby messaging.",
    image: SITE_ORIGIN + "/insight-media/e3-d.jpg",
  },
  "/events": {
    title: "When the crowd overwhelms the network | Jokuh",
    description: "A field guide for event crews testing nearby messaging between two locations before and during a festival.",
    image: SITE_ORIGIN + "/insight-media/night.webp",
  },
  "/off-grid": {
    title: "How to message without internet | Jokuh",
    description: "Set up off-grid communications on nearby phones. Learn how to text Bitchat users over Bluetooth and when you need a separate Meshtastic radio.",
    image: SITE_ORIGIN + "/insight-media/lit-d.jpg",
  },
  "/newsroom": { title: "Jokuh Newsroom", description: "News and updates from Jokuh." },
  "/stories": { title: "Jokuh Stories", description: "Stories from people who use Jokuh." },
  "/shipped": { title: "Shipped · Jokuh", description: "What Jokuh shipped, week by week." },
  "/careers": { title: "Jokuh Careers", description: "Open roles and how we work at Jokuh." },
  "/careers/roles": { title: "Open Roles · Jokuh Careers", description: "Open roles at Jokuh." },
  "/business": { title: "Jokuh Business", description: "Jokuh for teams and businesses." },
  "/manifesto": { title: "Jokuh Manifesto", description: "Why we are building Jokuh." },
  "/brand": { title: "Jokuh Brand", description: "Jokuh logos, colors and brand guidelines." },
  "/demo": { title: "Try Jokuh", description: "Try Jokuh in your browser." },
};

/**
 * Safe trade invite links (`/trade/<id>#k=<invite code>`) are private: every one gets the same generic title and
 * description, and the canonical is `/trade` so the trade id never appears in a meta tag.
 */
export const SAFE_TRADE_META: RouteMeta = {
  title: "Safe trade on Jokuh",
  description: "You were invited to a Safe trade on Jokuh",
};

export function isSafeTradePath(pathname: string): boolean {
  return pathname === "/trade" || pathname.startsWith("/trade/");
}

/** **Returns** the canonical path: no trailing slash (except `/`), no query or hash. */
export function canonicalPath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

/**
 * **Returns** meta for a path: its own entry when listed, else the site defaults. Detail routes
 * (`/newsroom/:slug`, `/stories/:slug`) fall back to defaults here; their pages set the title client-side.
 */
export function resolveRouteMeta(pathname: string): Required<RouteMeta> & { canonical: string; listed: boolean } {
  if (isSafeTradePath(pathname)) {
    return { ...SAFE_TRADE_META, image: DEFAULT_OG_IMAGE, canonical: `${SITE_ORIGIN}/trade`, listed: true };
  }
  const path = canonicalPath(pathname);
  const own = ROUTE_META[path];
  const meta = own ?? ROUTE_META["/"]!;
  return {
    title: meta.title,
    description: meta.description,
    image: meta.image ?? DEFAULT_OG_IMAGE,
    canonical: `${SITE_ORIGIN}${path === "/" ? "/" : path}`,
    listed: Boolean(own),
  };
}
