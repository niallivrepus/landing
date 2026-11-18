/**
 * **Purpose:** Keeps <title>, meta description, canonical and OG/Twitter tags in sync for jokuh.com/tools pages on
 * client-side navigation, and restores the previous values when the page unmounts. The first load already has
 * them from the prerendered HTML.
 * **Connects to:** `pages/ToolsPages.tsx` (inside the marketing SPA), `ui/ToolsStandaloneApp.tsx` (slim entry).
 */
import { useEffect } from "react";
import { canonicalFor } from "./seo";

type HeadTarget = { selector: string; attr: "content" | "href"; create: () => HTMLElement };

function metaTag(attr: "name" | "property", key: string): HeadTarget {
  return {
    selector: `meta[${attr}="${key}"]`,
    attr: "content",
    create: () => {
      const el = document.createElement("meta");
      el.setAttribute(attr, key);
      return el;
    },
  };
}

const CANONICAL: HeadTarget = {
  selector: 'link[rel="canonical"]',
  attr: "href",
  create: () => {
    const el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    return el;
  },
};

/** Sets title + description + canonical + OG/Twitter for this page, and puts the previous values back on leave. */
export function useToolsHead(title: string, description: string, path: string) {
  useEffect(() => {
    const url = canonicalFor(path);
    const writes: [HeadTarget, string][] = [
      [metaTag("name", "description"), description],
      [metaTag("property", "og:title"), title],
      [metaTag("property", "og:description"), description],
      [metaTag("property", "og:url"), url],
      [metaTag("name", "twitter:title"), title],
      [metaTag("name", "twitter:description"), description],
      [CANONICAL, url],
    ];
    const previousTitle = document.title;
    document.title = title;
    const restore: (() => void)[] = [];
    for (const [target, value] of writes) {
      let el = document.head.querySelector<HTMLElement>(target.selector);
      const created = !el;
      if (!el) {
        el = target.create();
        document.head.appendChild(el);
      }
      const previous = el.getAttribute(target.attr);
      el.setAttribute(target.attr, value);
      const node = el;
      restore.push(() => (created ? node.remove() : previous !== null && node.setAttribute(target.attr, previous)));
    }
    return () => {
      document.title = previousTitle;
      restore.forEach((fn) => fn());
    };
  }, [title, description, path]);
}

