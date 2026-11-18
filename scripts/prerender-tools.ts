#!/usr/bin/env tsx
/**
 * **Purpose:** Build-time prerender for jokuh.com/tools. After `vite build`, writes crawler-ready, fast-painting HTML
 * for `/tools` and every registry SEO page (`dist/tools/index.html`, `dist/tools/<slug>/index.html`):
 *   - head: title, meta description, canonical, OG/Twitter, JSON-LD (SoftwareApplication + FAQPage +
 *     BreadcrumbList; CollectionPage on /tools), critical CSS inlined (fonts, chrome, buttons, tools.css);
 *   - body: the real page (H1, intro, the idle tool card, how-to, FAQ, related links) from `renderToString` of the
 *     same React app the browser hydrates (`ToolsStandaloneApp`), so nothing is replaced on load;
 *   - scripts: the slim `tools-entry` chunk (from the Vite manifest) instead of the full marketing SPA entry.
 * Also appends the URLs to `dist/sitemap.xml`.
 * **Connects to:** `src/tools/*`, `src/styles/{tools,tools-chrome,jokuh-buttons}.css`, `vite.config.ts` (input +
 * manifest), `server/static-middleware.ts` (serves `<path>/index.html`), `package.json` `build:landing`.
 * Usage: `tsx scripts/prerender-tools.ts [distDir]` (default `dist`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { TOOLS_INDEX_COPY, toolPageCopy } from "../src/tools/content";
import { TOOL_PAGES, toolPath } from "../src/tools/registry";
import { OG_IMAGE, TOOLS_PATH, canonicalFor, jsonLdScriptBody, toolPageJsonLd, toolsIndexJsonLd } from "../src/tools/seo";
import { ToolsStandaloneApp } from "../src/tools/ui/ToolsStandaloneApp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, process.argv[2] ?? "dist");
const shellPath = join(dist, "index.html");
if (!existsSync(shellPath)) {
  console.error(`[prerender-tools] ${shellPath} not found; run vite build first`);
  process.exit(1);
}
const shell = readFileSync(shellPath, "utf8");

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function minifyCss(css: string): string {
  return (
    css
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\s+/g, " ")
      // Never touch whitespace before ":" — ".a :is(b)" (descendant) differs from ".a:is(b)".
      .replace(/\s*([{};,>])\s*/g, "$1")
      .replace(/:\s+/g, ":")
      .replace(/;}/g, "}")
      .trim()
  );
}

// ---------- Vite manifest → tools entry script + its static imports ----------

type ManifestChunk = { file: string; imports?: string[]; css?: string[]; isEntry?: boolean };
const manifestPath = join(dist, ".vite", "manifest.json");
if (!existsSync(manifestPath)) {
  console.error("[prerender-tools] dist/.vite/manifest.json missing; vite.config.ts must set build.manifest");
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<string, ManifestChunk>;
const entry = manifest["src/tools/entry.tsx"];
if (!entry) {
  console.error("[prerender-tools] tools entry missing from the manifest; check rollupOptions.input in vite.config.ts");
  process.exit(1);
}
const preloadFiles = new Set<string>();
const visit = (key: string) => {
  const chunk = manifest[key];
  if (!chunk || preloadFiles.has(chunk.file)) return;
  preloadFiles.add(chunk.file);
  chunk.imports?.forEach(visit);
};
entry.imports?.forEach(visit);

const FONT_FACES = (
  [
    [400, "Satoshi-Regular"],
    [500, "Satoshi-Medium"],
    [700, "Satoshi-Bold"],
  ] as const
)
  .map(([weight, file]) => `@font-face{font-family:"Satoshi";src:url("/fonts/${file}.otf") format("opentype");font-weight:${weight};font-style:normal;font-display:swap}`)
  .join("");

const inlineCss = minifyCss(
  [
    FONT_FACES,
    readFileSync(resolve(root, "src/styles/tools-chrome.css"), "utf8"),
    readFileSync(resolve(root, "src/styles/jokuh-buttons.css"), "utf8"),
    readFileSync(resolve(root, "src/styles/tools.css"), "utf8"),
  ].join("\n"),
);

const HEAD_ASSETS = [
  '<link rel="preload" as="font" type="font/otf" href="/fonts/Satoshi-Bold.otf" crossorigin />',
  `<script type="module" crossorigin src="/${entry.file}"></script>`,
  ...[...preloadFiles].map((file) => `<link rel="modulepreload" crossorigin href="/${file}" />`),
].join("\n    ");

type PageSpec = { path: string; title: string; description: string; jsonLd: Record<string, unknown>[] };

function replaceMeta(html: string, attr: "name" | "property", key: string, value: string): string {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(value)}" />`;
  const re = new RegExp(`<meta\\s+${attr}="${key.replace(/[.:]/g, "\\$&")}"[\\s\\S]*?/>`);
  return re.test(html) ? html.replace(re, tag) : html.replace("</head>", `    ${tag}\n  </head>`);
}

function renderPage(spec: PageSpec): string {
  let html = shell;
  const url = canonicalFor(spec.path);
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(spec.title)}</title>`);
  html = replaceMeta(html, "name", "description", spec.description);
  html = replaceMeta(html, "property", "og:title", spec.title);
  html = replaceMeta(html, "property", "og:description", spec.description);
  html = replaceMeta(html, "property", "og:url", url);
  html = replaceMeta(html, "property", "og:image", OG_IMAGE);
  html = replaceMeta(html, "name", "twitter:title", spec.title);
  html = replaceMeta(html, "name", "twitter:description", spec.description);

  // Swap the marketing SPA entry for the slim tools entry; drop the render-blocking serif font the tools don't use
  // and the SPA's own preloads.
  const spaEntry = /<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js"><\/script>\s*/;
  if (!spaEntry.test(html)) throw new Error("SPA entry <script> not found in dist/index.html; update prerender-tools.ts");
  html = html.replace(spaEntry, "");
  html = html.replace(/<link rel="modulepreload"[^>]*>\s*/g, "");
  html = html.replace(/<link rel="stylesheet"[^>]*href="\/assets\/[^"]+"[^>]*>\s*/g, "");
  html = html.replace(/<link\s+href="https:\/\/fonts\.googleapis\.com[^>]*>\s*/g, "");
  html = html.replace(/<link rel="preconnect"[^>]*fonts\.g[^>]*>\s*/g, "");

  const head = [
    `<link rel="canonical" href="${url}" />`,
    HEAD_ASSETS,
    `<style data-tools-critical>${inlineCss}</style>`,
    ...spec.jsonLd.map((data) => `<script type="application/ld+json">${jsonLdScriptBody(data)}</script>`),
  ].join("\n    ");
  html = html.replace("</head>", `    ${head}\n  </head>`);

  const app = renderToString(createElement(StaticRouter, { location: spec.path }, createElement(ToolsStandaloneApp)));
  const rootRe = /(?:<!--\s*Crawler-visible[\s\S]*?-->\s*)?<div id="root">[\s\S]*?<\/div>(?=\s*<\/body>)/;
  if (!rootRe.test(html)) throw new Error("index.html #root block not found; update prerender-tools.ts");
  return html.replace(rootRe, `<div id="root">${app}</div>`);
}

function write(path: string, html: string) {
  const file = join(dist, path.replace(/^\//, ""), "index.html");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html);
}

write(
  TOOLS_PATH,
  renderPage({ path: TOOLS_PATH, title: TOOLS_INDEX_COPY.metaTitle, description: TOOLS_INDEX_COPY.description, jsonLd: toolsIndexJsonLd(TOOL_PAGES) }),
);
for (const page of TOOL_PAGES) {
  const copy = toolPageCopy(page);
  const path = toolPath(page.slug);
  write(path, renderPage({ path, title: copy.metaTitle, description: copy.description, jsonLd: toolPageJsonLd(page) }));
}

// Sitemap: add /tools + every tool page (idempotent).
const sitemapPath = join(dist, "sitemap.xml");
if (existsSync(sitemapPath)) {
  let sitemap = readFileSync(sitemapPath, "utf8");
  const urls = [TOOLS_PATH, ...TOOL_PAGES.map((p) => toolPath(p.slug))]
    .map((p) => canonicalFor(p))
    .filter((loc) => !sitemap.includes(`<loc>${loc}</loc>`));
  if (urls.length) {
    const entries = urls.map((loc) => `  <url>\n    <loc>${loc}</loc>\n  </url>`).join("\n");
    sitemap = sitemap.replace("</urlset>", `${entries}\n</urlset>`);
    writeFileSync(sitemapPath, sitemap);
  }
}

console.log(
  `[prerender-tools] wrote /tools + ${TOOL_PAGES.length} tool pages (entry ${entry.file}, ${preloadFiles.size} preloads) and the sitemap`,
);
