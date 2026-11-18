/**
 * **Purpose:** Canonical URLs and JSON-LD (`SoftwareApplication`, `FAQPage`, `BreadcrumbList`) for jokuh.com/tools.
 * **Connects to:** `content.ts` (copy), `scripts/prerender-tools.tsx` (writes these into the static HTML),
 * `pages/ToolsPages.tsx` (keeps title/description/canonical in sync on client-side navigation).
 * Origin matches `index.html` og:url and `public/sitemap.xml` (`https://www.jokuh.com`).
 */
import { TOOLS_INDEX_COPY, toolPageCopy } from "./content";
import { categoryLabel, pageRunMode, toolPath, type ToolPage } from "./registry";

export const SITE_ORIGIN = "https://www.jokuh.com";
export const TOOLS_PATH = "/tools";
export const OG_IMAGE = `${SITE_ORIGIN}/og-default.png`;

export function canonicalFor(path: string): string {
  return `${SITE_ORIGIN}${path}`;
}

type JsonLd = Record<string, unknown>;

function breadcrumb(items: { name: string; path: string }[]): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonicalFor(item.path),
    })),
  };
}

export function toolPageJsonLd(page: ToolPage): JsonLd[] {
  const copy = toolPageCopy(page);
  const path = toolPath(page.slug);
  const category = page.tool.category === "media" ? "MultimediaApplication" : "UtilitiesApplication";
  return [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: copy.h1,
      url: canonicalFor(path),
      description: copy.description,
      applicationCategory: category,
      operatingSystem: "Any (web browser)",
      browserRequirements: "Requires JavaScript and a modern browser.",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      featureList: [
        "No sign-up",
        "No ads",
        "No watermark",
        pageRunMode(page) === "device" ? "Runs in your browser" : "Server files deleted within one hour",
      ],
      publisher: { "@type": "Organization", name: "Jokuh", url: `${SITE_ORIGIN}/` },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: copy.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
    breadcrumb([
      { name: "Jokuh", path: "/" },
      { name: "Tools", path: TOOLS_PATH },
      { name: copy.h1, path },
    ]),
  ];
}

export function toolsIndexJsonLd(pages: ToolPage[]): JsonLd[] {
  return [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: TOOLS_INDEX_COPY.h1,
      url: canonicalFor(TOOLS_PATH),
      description: TOOLS_INDEX_COPY.description,
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: pages.length,
        itemListElement: pages.map((page, index) => ({
          "@type": "ListItem",
          position: index + 1,
          url: canonicalFor(toolPath(page.slug)),
          name: `${toolPageCopy(page).h1} (${categoryLabel(page.tool.category)})`,
        })),
      },
    },
    breadcrumb([
      { name: "Jokuh", path: "/" },
      { name: "Tools", path: TOOLS_PATH },
    ]),
  ];
}

/** Serialises JSON-LD for a `<script type="application/ld+json">` body (escapes `<` so text can't close the tag). */
export function jsonLdScriptBody(data: JsonLd): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
