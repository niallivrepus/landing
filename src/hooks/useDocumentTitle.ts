import { useEffect } from "react";
import { SITE_DOCUMENT_TITLE } from "../data/landing-hero-copy";
import { resolveRouteMeta } from "../data/route-meta";

/**
 * Default `document.title` when a route does not pass a page-specific title.
 * Matches `index.html` `<title>` / `og:title` and `SITE_DOCUMENT_TITLE`.
 */
export const DEFAULT_SITE_TITLE = SITE_DOCUMENT_TITLE;

function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

/**
 * Sets the browser tab title for the current marketing route, plus the description, canonical URL and
 * og/twitter tags from `data/route-meta.ts` (the server writes the same tags into the first HTML response).
 * Omitting `title` keeps the canonical homepage / site title so new pages
 * do not fall back to a stale Vite or host default.
 */
export function useDocumentTitle(title: string = DEFAULT_SITE_TITLE) {
  useEffect(() => {
    document.title = title;
    const meta = resolveRouteMeta(window.location.pathname);
    setCanonical(meta.canonical);
    setMeta("property", "og:url", meta.canonical);
    setMeta("property", "og:title", title);
    setMeta("name", "twitter:title", title);
    setMeta("name", "description", meta.description);
    setMeta("property", "og:description", meta.description);
    setMeta("name", "twitter:description", meta.description);
    setMeta("property", "og:image", meta.image);
    setMeta("name", "twitter:image", meta.image);
  }, [title]);
}
