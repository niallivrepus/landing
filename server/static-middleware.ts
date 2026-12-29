import { guide } from "../src/data/off-grid-guide";
import { createReadStream, existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import type { ServerResponse } from "node:http";
import type { Connect } from "vite";
import { isHiddenRoute, redirectTargetFor } from "../src/config/hidden-routes";
import { newsHtml, eventsHtml } from "../src/data/journal";
import { canonicalPath, isSafeTradePath, resolveRouteMeta } from "../src/data/route-meta";

const MIME_TYPES: Record<string, string> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  // pdf.js ships its worker as `.mjs`; module workers refuse anything but a JavaScript MIME type.
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".mp4": "video/mp4",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".xml": "application/xml; charset=utf-8",
  ".dmg": "application/x-apple-diskimage",
};

/** Android early access APK (GitHub Release asset; too big for the image). `/android` and `/downloads/Jokuh.apk` 302 here. */
export const DEFAULT_ANDROID_APK_URL =
  "https://github.com/niallivrepus/landing/releases/download/android-1.0-2026122601/Jokuh.apk";

/** GitHub Release asset used when the image was not baked into `/downloads/Jokuh.dmg`. */
export const DEFAULT_MACOS_DMG_FALLBACK_URL =
  "https://github.com/niallivrepus/landing/releases/download/macos-1.0.25/Jokuh.dmg";

/**
 * Report-only CSP for the Vite marketing SPA: self (fonts are self-hosted), app.jokuh.com, and images.
 * Inline scripts in `index.html` (theme, SW cleanup, preloads) stay allowed; enforcement would break them.
 */
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob:",
  "connect-src 'self' https://app.jokuh.com https://*.supabase.co",
  "frame-src 'self' https://app.jokuh.com",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

/**
 * Pulse meeting paths typed on the marketing domain. `/m/<code>` is the short canonical share link
 * (`jokuh.com/m/<code>` → `app.jokuh.com/m/<code>` → `/pulse/join/<code>` in the app router); the rest are
 * the hub aliases and join/RSVP routes. Permanent (308) so browsers and mail clients cache the hop and the
 * method/body survive. **Parity:** `vercel.json` redirects, `services/www/Caddyfile` in `jokuh-live`.
 */
export const PULSE_MEETING_PREFIXES = [
  "/m",
  "/meet",
  "/pulse",
  "/join",
  "/newmeet",
  "/new-meeting",
  "/newmeeting",
  // Public shareable call recap page (`app.jokuh.com/recap/<token>`, jokuh-live plan §2.4).
  "/recap",
  // Public Profile Live watch page (`app.jokuh.com/live/<handle>`, jokuh-live `docs/profile-live-contract.md`):
  // signed-out viewers watch public lives without an account.
  "/live",
  // Town join links (`jokuh.com/t/<token>`, the QR sticker and shared link): the guest join page lives in the app.
  "/t",
] as const;

type RedirectRule = {
  match: (path: string) => boolean;
  location: (path: string, search: string) => string;
  status?: number;
  /** Adds `X-Robots-Tag: noindex, nofollow`, `Referrer-Policy: no-referrer` and `no-store` to the hop. */
  noindex?: boolean;
};

/**
 * **Returns** app handoff redirects previously configured in `vercel.json` / `Caddyfile`.
 */
function buildRedirectRules(appOrigin: string): RedirectRule[] {
  const app = appOrigin.replace(/\/$/, "");

  return [
    {
      match: (path) => path === "/sandbox" || path.startsWith("/sandbox/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    {
      match: (path) => path === "/dd" || path.startsWith("/dd/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    {
      match: (path) => path === "/dataroom" || path.startsWith("/dataroom/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    {
      match: (path) => path === "/oo" || path.startsWith("/oo/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    {
      match: (path) => path === "/xx/investpipeline" || path.startsWith("/xx/investpipeline/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    ...PULSE_MEETING_PREFIXES.map<RedirectRule>((prefix) => ({
      match: (path) => path === prefix || path.startsWith(`${prefix}/`),
      location: (path, search) => `${app}${path}${search}`,
      status: 308,
    })),
    // White-labelled OAuth for agent/app connectors (jokuh-live `docs/connectors-white-label.md`): providers redirect
    // to `https://www.jokuh.com/connect/callback` (our domain on the consent + URL bar), and the browser is bounced —
    // never fetched server-side — to Composio's callback with every query param intact so the flow completes.
    {
      match: (path) => path === "/connect/callback" || path === "/connect/callback/",
      location: (_path, search) => `https://backend.composio.dev/api/v3/toolkits/auth/callback${search}`,
    },
    // Public profile links shared as `jokuh.com/@handle` (plus canonical `/id/<handle>`, legacy `/u/<handle>`,
    // and `/peer/<uuid>` universal links) render in the app, which serves the logged-out profile page.
    // 302 so the canonical share host can move later without browsers caching the hop.
    // **Parity:** `services/www/Caddyfile` `@publicProduct` in `jokuh-live`; share builder `JokuhProfileShare`.
    {
      match: (path) =>
        /^\/@[A-Za-z0-9](?:[A-Za-z0-9-]{0,30}[A-Za-z0-9])?\/?$/.test(path) ||
        path.startsWith("/id/") ||
        path.startsWith("/u/") ||
        path.startsWith("/peer/"),
      location: (path, search) => `${app}${path}${search}`,
    },
    // Town invite links (`/bi/<code>?ref=&s=bb&i=<friend code>`) typed or shared on the marketing domain open the
    // invite page in the app, query kept (who invited, the friend code). 302 like the profile links above.
    // **Parity:** share builder `JokuhBubbleInviteShare.buildBubbleInviteShareURL` in `jokuh-live`.
    {
      match: (path) => /^\/bi\/[^/]+\/?$/.test(path),
      location: (path, search) => `${app}${path}${search}`,
    },
    // Single-item promise links `jokuh.com/p/<token>` (jokuh-live `docs/meeting-promises.md`): one item for one
    // person outside Jokuh, served by the app's public page. 302 (never cached), never indexed, and the token never
    // rides a Referer. **Parity:** `services/www/Caddyfile` `@promiseItem` and `frontend/Caddyfile` in `jokuh-live`.
    {
      match: (path) => /^\/p\/[^/]+\/?$/.test(path),
      location: (path, search) => `${app}${path}${search}`,
      noindex: true,
    },
  ];
}


/** 302/301/308 with security headers so HSTS applies on protocol/host hops too. */
function redirect(res: ServerResponse, location: string, status = 302, noindex = false) {
  res.statusCode = status;
  res.setHeader("Location", location);
  applySecurityHeaders(res);
  if (noindex) {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
  }
  res.end();
}

/**
 * Client-side routes that SPA-fallback with HTTP 200 + `index.html`.
 * Unknown paths serve `not-found.html` with HTTP 404 — never the homepage shell.
 */
const KNOWN_SPA_PREFIXES = [
  "/batcoin",
  // Safe trade invite links (`/trade/<id>#k=<invite code>`): the SPA page reads the code from the fragment, which
  // browsers never send here. Served with noindex and no-store (`sendSpaShell`).
  "/trade",
  "/demo",
  "/newsroom",
  "/journal",
  "/news",
  "/rss",
  "/shipped",
  "/stories",
  "/blurbs",
  "/spine",
  "/calls",
  "/messages",
  "/profile",
  "/agents",
  "/tools",
  "/contact",
  "/pricing",
  "/privacy",
  "/terms",
  "/support",
  "/security",
  "/defense",
  "/off-grid",
  "/help",
  "/legal",
  "/brand",
  "/brand-guidelines",
  "/manifesto",
  "/about",
  "/business",
  "/invest",
  "/pitchdeck",
  "/pitch-deck",
  "/concepts",
  "/charter",
  "/careers",
  "/prompt",
  "/research",
] as const;

/**
 * **Purpose:** True for client-side routes that must receive `index.html` at HTTP 200.
 * **Connects to:** `KNOWN_SPA_PREFIXES`; `/` is always the marketing homepage.
 * **Inputs:** Request pathname (no query).
 * **Outputs:** Whether the Node server should SPA-fallback instead of serving `not-found.html`.
 */
function isKnownSpaPath(pathname: string): boolean {
  if (pathname === "/" || canonicalPath(pathname) === "/events") return true;
  return KNOWN_SPA_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Old App Store / legal HTML URLs that React still redirects onto live pages. */
const KNOWN_HTML_SPA_ALIASES = [
  "/legal/privacy-policy.html",
  "/legal/terms-of-service.html",
  "/legal/support.html",
] as const;

/**
 * **Purpose:** Read the original request scheme behind Railway / a TLS terminator.
 * **Connects to:** HTTP→HTTPS 301 in `createStaticMiddleware`.
 * **Inputs:** Incoming headers (`x-forwarded-proto` may be a comma list).
 * **Outputs:** First hop proto, lowercased, or empty if absent.
 */
function forwardedProto(req: { headers: { [key: string]: string | string[] | undefined } }): string {
  const raw = req.headers["x-forwarded-proto"];
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value?.split(",")[0]?.trim().toLowerCase() ?? "";
}

/**
 * **Purpose:** Normalize the request verb so HEAD can share GET header logic without a body.
 * **Connects to:** `sendFile`, `sendPlainNotFound` — Node `IncomingMessage.method`.
 * **Inputs:** Raw `req.method` (may be missing).
 * **Outputs:** Uppercase method string; defaults to GET.
 */
function requestMethod(method: string | undefined): string {
  return (method ?? "GET").toUpperCase();
}

/**
 * **Purpose:** Attach browser security headers on every HTML and static file response.
 * **Connects to:** `sendFile` and `sendPlainNotFound` in this middleware.
 * **Inputs:** Node `ServerResponse` about to be committed.
 * **Outputs:** Mutates response headers. CSP is Report-Only so Gooey/inline `index.html` scripts keep working.
 */
function applySecurityHeaders(res: ServerResponse, options: { sameOriginFrame?: boolean } = {}): void {
  res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", options.sameOriginFrame ? "SAMEORIGIN" : "DENY");
  res.setHeader(
    "Content-Security-Policy-Report-Only",
    options.sameOriginFrame ? CSP_REPORT_ONLY.replace("frame-ancestors 'none'", "frame-ancestors 'self'") : CSP_REPORT_ONLY,
  );
}

/**
 * The interactive figures in `public/figures/` are embedded in our own pages (`FigureEmbed.tsx`), so only
 * that folder may be framed, and only by jokuh.com itself. Everything else stays `DENY`.
 */
function isSameOriginFramable(filePath: string): boolean {
  const path = filePath.replace(/\\/g, "/");
  return path.includes("/figures/") || path.endsWith("/front-door/phone-text/radio-text.html");
}

/**
 * **Purpose:** Choose a caching policy per asset class so returning visitors stop re-downloading
 * the bundle on every load.
 * **Connects to:** `sendFile` — applied to every static response.
 *
 * Vite emits content-hashed filenames under `/assets/`, so those can be cached forever: a new build
 * produces a new name and the old entry is simply never requested again. Everything else must
 * revalidate. `index.html` is the shell that *points* at those hashes, so caching it would pin a
 * visitor to a stale bundle. `/downloads/Jokuh.dmg` matters even more: the URL is stable across
 * releases while the bytes change, so a long cache would keep handing people the previous build.
 */
function cacheControlFor(filePath: string): string {
  const normalized = filePath.replace(/\\/g, "/");
  if (normalized.includes("/assets/")) {
    return "public, max-age=31536000, immutable";
  }
  if (extname(filePath).toLowerCase() === ".dmg") {
    return "public, max-age=300, must-revalidate";
  }
  return "no-cache";
}

/**
 * **Purpose:** Send a static file with Content-Length, security headers, and an attachment name for `.dmg`.
 * **Connects to:** AASA, hashed Vite assets, SPA `index.html`, and `not-found.html`.
 * **Inputs:** Response, absolute file path, MIME type, status (default 200), HTTP method.
 * **Outputs:** Headers + status always. GET pipes the file body; HEAD ends with no body.
 */
function sendFile(
  res: ServerResponse,
  filePath: string,
  contentType: string,
  status = 200,
  method = "GET",
) {
  const size = statSync(filePath).size;
  res.statusCode = status;
  res.setHeader("Content-Type", contentType);
  res.setHeader("Content-Length", String(size));
  res.setHeader("Cache-Control", cacheControlFor(filePath));
  applySecurityHeaders(res, { sameOriginFrame: isSameOriginFramable(filePath) });
  if (extname(filePath).toLowerCase() === ".dmg") {
    res.setHeader("Content-Disposition", 'attachment; filename="Jokuh.dmg"');
  }
  // Public build-log feed the Jokuh apps (app.jokuh.com, iOS, Android) read for Spine update memories.
  if (filePath.replace(/\\/g, "/").endsWith("/shipped-feed.json")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  if (requestMethod(method) === "HEAD") {
    res.end();
    return;
  }
  createReadStream(filePath).pipe(res);
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/**
 * **Purpose:** Write the route's title, description, canonical and og/twitter tags into the SPA shell so link
 * previews and crawlers that do not run JS see the right page (the client re-applies the same values).
 * **Connects to:** `src/data/route-meta.ts`, `src/hooks/useDocumentTitle.ts`, the tags in `index.html`.
 * **Inputs:** The built `index.html` text and the request pathname. **Outputs:** The rewritten HTML.
 */
export function injectRouteMeta(html: string, pathname: string): string {
  const meta = resolveRouteMeta(pathname);
  const title = escapeHtml(meta.title);
  const description = escapeHtml(meta.description);
  const setContent = (input: string, attr: "name" | "property", key: string, value: string) =>
    input.replace(new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`), (_m, a: string, b: string) => `${a}${value}${b}`);
  let out = html.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);
  out = out.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, (_m, a: string, b: string) => `${a}${escapeHtml(meta.canonical)}${b}`);
  out = setContent(out, "name", "description", description);
  out = setContent(out, "property", "og:title", title);
  out = setContent(out, "property", "og:description", description);
  out = setContent(out, "property", "og:url", escapeHtml(meta.canonical));
  out = setContent(out, "property", "og:image", escapeHtml(meta.image));
  out = setContent(out, "name", "twitter:title", title);
  out = setContent(out, "name", "twitter:description", description);
  out = setContent(out, "name", "twitter:image", escapeHtml(meta.image));
  const path = canonicalPath(pathname);
  const body = path === "/news" ? newsHtml : path === "/events" ? eventsHtml :
    path === "/off-grid" ? `<h1>No signal? Keep talking.</h1><p>${description}</p><h2>Off-grid communications</h2>${guide.map(item =>
      `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p>` +
      (item.link ? `<a href="${escapeHtml(item.link)}">${escapeHtml(item.label!)}</a>` : "")
    ).join("")}<a href="/news">News &amp; Insights</a>` : null;
  if (body) {
    out = out.replace(/<div id="root">[\s\S]*?<\/div>/, () => `<div id="root">${body}</div>`);
    const schema = { "@context": "https://schema.org", "@type": path === "/news" ? "CollectionPage" : "WebPage",
      name: meta.title, url: meta.canonical, description: meta.description, image: meta.image };
    out = out.replace("</head>", () => `<script type="application/ld+json">${JSON.stringify(schema)}</script></head>`);
  }
  return out;
}

const shellCache = new Map<string, { mtimeMs: number; html: string }>();

/** **Purpose:** Send the SPA `index.html` with per-route meta injected (cached per file mtime). */
function sendSpaShell(res: ServerResponse, indexPath: string, pathname: string, method: string): void {
  const { mtimeMs } = statSync(indexPath);
  let cached = shellCache.get(indexPath);
  if (!cached || cached.mtimeMs !== mtimeMs) {
    cached = { mtimeMs, html: readFileSync(indexPath, "utf8") };
    shellCache.set(indexPath, cached);
  }
  const body = Buffer.from(injectRouteMeta(cached.html, pathname), "utf8");
  res.statusCode = 200;
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Content-Length", String(body.length));
  res.setHeader("Cache-Control", cacheControlFor(indexPath));
  applySecurityHeaders(res, { sameOriginFrame: isSameOriginFramable(indexPath) });
  if (isSafeTradePath(pathname)) {
    // Private links: never indexed, never cached, and the trade id never rides a Referer to another site.
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-store");
  }
  if (requestMethod(method) === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

/**
 * **Purpose:** 404 for missing files-with-extensions and a last-resort missing `not-found.html`.
 * **Connects to:** `applySecurityHeaders`; used when no crawl document is on disk.
 * **Inputs:** Response and HTTP method.
 * **Outputs:** HTTP 404 text/plain. HEAD sends headers only.
 */
function sendPlainNotFound(res: ServerResponse, method: string): void {
  const body = "Not found";
  res.statusCode = 404;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Length", String(Buffer.byteLength(body)));
  applySecurityHeaders(res);
  if (requestMethod(method) === "HEAD") {
    res.end();
    return;
  }
  res.end(body);
}

/**
 * **Purpose:** Locate the crawl-honest 404 document without falling back to the homepage shell.
 * **Connects to:** Vite copies `public/not-found.html` into `dist/` (`STATIC_ROOT`); sibling `public/` covers local runs that point `STATIC_ROOT` at `dist` before a rebuild.
 * **Inputs:** `staticRoot` from Railway / Vite (`dist`).
 * **Outputs:** Absolute path to `not-found.html`, or null if neither the root nor its sibling tree has the file.
 */
function resolveNotFoundHtml(staticRoot: string): string | null {
  const candidates = [
    join(staticRoot, "not-found.html"),
    join(dirname(staticRoot), "not-found.html"),
    join(dirname(staticRoot), "public", "not-found.html"),
  ];
  for (const candidate of candidates) {
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

/**
 * **Purpose:** Serve a dedicated 404 document for junk SPA URLs instead of the homepage `index.html`.
 * **Connects to:** `public/not-found.html` (copied into `dist` by Vite), `KNOWN_SPA_PREFIXES`.
 * **Inputs:** Response, static root, HTTP method.
 * **Outputs:** HTTP 404 with `not-found.html` body (or short text if the file is missing). HEAD sends headers only.
 */
function sendUnknownPathNotFound(res: ServerResponse, staticRoot: string, method: string): void {
  const notFoundPath = resolveNotFoundHtml(staticRoot);
  if (notFoundPath) {
    sendFile(res, notFoundPath, "text/html; charset=utf-8", 404, method);
    return;
  }
  sendPlainNotFound(res, method);
}

/** Paths with a build-time prerendered document (`/tools`, `/tools/<slug>`, trailing slash allowed). */
const PRERENDERED_PREFIXES = ["/tools", "/government", "/investors"] as const;

/**
 * **Purpose:** Find `<staticRoot><path>/index.html` for prerendered routes.
 * **Inputs:** Static root and request pathname. **Outputs:** Absolute file path, or null.
 */
function prerenderedHtmlPath(staticRoot: string, pathname: string): string | null {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (!PRERENDERED_PREFIXES.some((prefix) => clean === prefix || clean.startsWith(`${prefix}/`))) return null;
  if (!/^[a-z0-9/-]+$/.test(clean)) return null;
  const candidate = resolveSafePath(staticRoot, `${clean}/index.html`);
  return candidate && existsSync(candidate) && statSync(candidate).isFile() ? candidate : null;
}

function resolveSafePath(root: string, requestPath: string): string | null {
  const normalizedRoot = normalize(root);
  const candidate = normalize(join(root, requestPath));

  if (!candidate.startsWith(normalizedRoot)) {
    return null;
  }

  return candidate;
}

/**
 * Static assets, SPA fallback, AASA headers, and app handoff redirects for Railway production.
 */
export function createStaticMiddleware(options: {
  staticRoot: string;
  appOrigin: string;
  previewTools?: boolean;
  /** `apex` (default): 308 www → apex. `www`: serve www (GoDaddy forwards apex → www). */
  canonicalHost?: "apex" | "www";
  /**
   * Same-origin `/downloads/Jokuh.dmg` 302 target when the disk image is missing from the image.
   * **Connects to:** Docker bake in `Dockerfile`, `resolveMacDownloadUrl`.
   */
  macosDmgFallbackUrl?: string;
}): Connect.NextHandleFunction {
  const redirectRules = buildRedirectRules(options.appOrigin);
  const canonicalHost = options.canonicalHost ?? "apex";
  const macosDmgFallbackUrl = options.macosDmgFallbackUrl?.trim() || DEFAULT_MACOS_DMG_FALLBACK_URL;

  return (req, res, next) => {
    const resNode = res as ServerResponse;
    const method = requestMethod(req.method);
    const host = req.headers.host ?? "";
    const rawUrl = req.url ?? "/";
    const url = new URL(rawUrl, `http://${host}`);
    const pathname = url.pathname;
    const proto = forwardedProto(req);

    if (proto === "http" && host && !host.startsWith("localhost") && !host.startsWith("127.")) {
      redirect(resNode, `https://${host}${url.pathname}${url.search}`, 301);
      return;
    }

    if (canonicalHost === "www" && host && !host.startsWith("www.") && !host.startsWith("localhost")) {
      redirect(resNode, `https://www.${host}${url.pathname}${url.search}`, 308);
      return;
    }

    if (canonicalHost === "apex" && host.startsWith("www.")) {
      redirect(resNode, `https://${host.slice(4)}${url.pathname}${url.search}`, 308);
      return;
    }

    // Old URLs that moved to a live page (`/download` -> the Download Jokuh sheet at `/?get=1`).
    const movedTo = redirectTargetFor(pathname);
    if (movedTo) {
      redirect(resNode, movedTo, 302);
      return;
    }

    // Hidden marketing pages (`src/config/hidden-routes.ts`) go home. 302, not 301, so a page can come back later
    // without browsers having cached the hop. Files such as `/shipped-feed.json` and `/rss.xml` never match.
    const toolPreview = options.previewTools && (pathname === "/tools" || pathname.startsWith("/tools/"));
    if (isHiddenRoute(pathname) && !toolPreview) {
      redirect(resNode, `/${url.search}`, 302);
      return;
    }

    for (const rule of redirectRules) {
      if (rule.match(pathname)) {
        redirect(resNode, rule.location(pathname, url.search), rule.status ?? 302, rule.noindex === true);
        return;
      }
    }

    if (pathname === "/apple-app-site-association") {
      const aasaPath = resolveSafePath(options.staticRoot, "/.well-known/apple-app-site-association");
      if (aasaPath && existsSync(aasaPath)) {
        sendFile(resNode, aasaPath, "application/json", 200, method);
        return;
      }
    }

    // Android App Links + passkeys (Digital Asset Links): Play app signing key and the upload key (direct APK).
    if (pathname === "/.well-known/assetlinks.json") {
      const linksPath = resolveSafePath(options.staticRoot, pathname);
      if (linksPath && existsSync(linksPath)) {
        sendFile(resNode, linksPath, "application/json", 200, method);
        return;
      }
    }
    if (pathname === "/.well-known/apple-app-site-association") {
      const aasaPath = resolveSafePath(options.staticRoot, pathname);
      if (aasaPath && existsSync(aasaPath)) {
        sendFile(resNode, aasaPath, "application/json", 200, method);
        return;
      }
    }

    // Keep the original SPA entry for deep links and app handoffs.
    if (pathname === "/" || pathname === "/index.html") {
      const home = resolveSafePath(options.staticRoot, "/front-door/index.html");
      if (home && existsSync(home)) {
        sendFile(resNode, home, MIME_TYPES[".html"], 200, method);
        return;
      }
    }

    const filePath = resolveSafePath(options.staticRoot, pathname);
    if (filePath && existsSync(filePath) && statSync(filePath).isFile()) {
      const ext = extname(filePath).toLowerCase();
      sendFile(resNode, filePath, MIME_TYPES[ext] ?? "application/octet-stream", 200, method);
      return;
    }

    /** Android early access: the file itself, and a short link that opens the Download sheet on the Android tab. */
    if (pathname.toLowerCase() === "/downloads/jokuh.apk") {
      redirect(resNode, DEFAULT_ANDROID_APK_URL, 302);
      return;
    }
    if (pathname.toLowerCase() === "/android" || pathname.toLowerCase() === "/android/") {
      redirect(resNode, "/?get=android", 302);
      return;
    }

    /** Official Mac download stays on jokuh.com even if the 117MB dmg was not copied into the image. */
    if (pathname.toLowerCase() === "/downloads/jokuh.dmg") {
      redirect(resNode, macosDmgFallbackUrl, 302);
      return;
    }

    /**
     * Prerendered pages (`scripts/prerender-tools.ts` writes `dist/tools/<slug>/index.html`): crawler-ready HTML
     * with the page's own title, meta, JSON-LD and body. `/tools/<unknown>` gets the honest 404 instead of the
     * SPA shell, since every real tool page is prerendered.
     */
    const prerendered = prerenderedHtmlPath(options.staticRoot, pathname);
    if (prerendered) {
      sendFile(resNode, prerendered, "text/html; charset=utf-8", 200, method);
      return;
    }
    if (pathname.startsWith("/tools/") && extname(pathname).length === 0) {
      sendUnknownPathNotFound(resNode, options.staticRoot, method);
      return;
    }

    const hasFileExtension = extname(pathname).length > 0;
    const isHtmlSpaAlias = (KNOWN_HTML_SPA_ALIASES as readonly string[]).includes(pathname);
    if (hasFileExtension && !isHtmlSpaAlias) {
      sendPlainNotFound(resNode, method);
      return;
    }

    if (!isHtmlSpaAlias && !isKnownSpaPath(pathname)) {
      sendUnknownPathNotFound(resNode, options.staticRoot, method);
      return;
    }

    const indexPath = resolveSafePath(options.staticRoot, "/index.html");
    if (indexPath && existsSync(indexPath)) {
      sendSpaShell(resNode, indexPath, pathname, method);
      return;
    }

    next();
  };
}
