/**
 * **Purpose:** jokuh.com/tools index: H1, intro, search box, and every registry SEO page grouped by category.
 * Search filters client-side by name, formats and prompt phrases; the full grid is in the prerendered HTML.
 * **Connects to:** `registry.ts` (`TOOL_PAGES`, categories), `ToolPageBody.tsx` (`ToolTile`, CTA), `tools.css`.
 */
import { useId, useMemo, useState } from "react";
import { POPULAR_SLUGS, TOOLS_INDEX_COPY, pageCardLine, toolPageCopy } from "../content";
import { TOOL_CATEGORIES, TOOL_PAGES, categoryLabel, type ToolPage } from "../registry";
import { PromptBarCta, ToolTile } from "./ToolPageBody";

function haystack(page: ToolPage): string {
  return [
    toolPageCopy(page).h1,
    page.title,
    pageCardLine(page),
    page.from,
    page.to,
    page.slug.replace(/-/g, " "),
    page.tool.title,
    categoryLabel(page.tool.category),
    ...page.tool.phrases,
  ]
    .join(" ")
    .toLowerCase();
}

export function ToolsIndexBody() {
  const id = useId();
  const [query, setQuery] = useState("");
  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const index = useMemo(() => TOOL_PAGES.map((page) => ({ page, text: haystack(page) })), []);
  const matches = terms.length ? index.filter((entry) => terms.every((t) => entry.text.includes(t))).map((e) => e.page) : null;
  const popular = POPULAR_SLUGS.map((slug) => TOOL_PAGES.find((p) => p.slug === slug)).filter((p): p is ToolPage => !!p);

  return (
    <main className="tl-page">
      <div className="tl-shell tl-shell--wide">
        <header className="tl-hero" style={{ paddingTop: 40 }}>
          <h1 className="tl-h1">{TOOLS_INDEX_COPY.h1}</h1>
          <p className="tl-intro">{TOOLS_INDEX_COPY.intro}</p>
          <div className="tl-search" role="search">
            <svg className="tl-search__icon" viewBox="0 0 16 16" fill="none" aria-hidden>
              <circle cx="7" cy="7" r="5.25" stroke="currentColor" strokeWidth="1.5" />
              <path d="M11 11l3.5 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <label className="tl-sr-only" htmlFor={id}>
              Search tools
            </label>
            <input
              id={id}
              className="tl-input"
              type="search"
              placeholder="Search: mp3, heic, merge pdf, qr…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              autoComplete="off"
              data-testid="tools-search"
            />
          </div>
        </header>

        {matches ? (
          <section className="tl-cat" aria-live="polite">
            <h2 className="tl-h2">
              {matches.length ? `${matches.length} tool${matches.length === 1 ? "" : "s"}` : `No tools match “${query.trim()}”`}
            </h2>
            {matches.length ? (
              <ul className="tl-grid tl-grid--3">
                {matches.map((page) => (
                  <li key={page.slug}>
                    <ToolTile page={page} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="tl-empty">Try a format like “mp4”, or a job like “compress”.</p>
            )}
          </section>
        ) : (
          <>
            <section className="tl-cat" aria-labelledby="tl-popular">
              <h2 className="tl-h2" id="tl-popular">
                Popular
              </h2>
              <ul className="tl-grid tl-grid--3">
                {popular.map((page) => (
                  <li key={page.slug}>
                    <ToolTile page={page} />
                  </li>
                ))}
              </ul>
            </section>
            {TOOL_CATEGORIES.map((category) => {
              const pages = TOOL_PAGES.filter((p) => p.tool.category === category.id);
              if (!pages.length) return null;
              return (
                <section className="tl-cat" key={category.id} aria-labelledby={`tl-cat-${category.id}`} data-testid="tools-category">
                  <h2 className="tl-h2" id={`tl-cat-${category.id}`}>
                    {category.label}
                  </h2>
                  <p className="tl-cat__blurb">{category.blurb}</p>
                  <ul className="tl-grid tl-grid--3">
                    {pages.map((page) => (
                      <li key={page.slug}>
                        <ToolTile page={page} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </>
        )}

        <PromptBarCta example="convert this to mp3" />
      </div>
    </main>
  );
}
