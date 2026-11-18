/**
 * **Purpose:** Content of one jokuh.com/tools/<slug> page: breadcrumb, search-intent H1, intro, the working tool
 * (above the fold), 3-step how-to, FAQ, related tools, and the "Do this from your prompt bar" CTA.
 * **SSR-safe:** rendered to static HTML at build time by `scripts/prerender-tools.tsx` and rendered again by React
 * on load (`pages/ToolsPages.tsx`), so crawlers and visitors see the same words.
 * **Connects to:** `content.ts`, `registry.ts`, `ToolRunner.tsx`, `TextToolRunner.tsx`, `styles/tools.css`.
 */
import { Link } from "react-router-dom";
import { pageCardLine, relatedPages, toolPageCopy } from "../content";
import { categoryLabel, pageRunMode, toolPath, type ToolPage } from "../registry";
import { TextToolRunner } from "./TextToolRunner";
import { ToolRunner } from "./ToolRunner";

export function ToolTile({ page }: { page: ToolPage }) {
  const copy = toolPageCopy(page);
  const mode = page.tool.kind === "text" ? "device" : pageRunMode(page);
  return (
    <Link className="tl-tile" to={toolPath(page.slug)} data-testid="tool-tile">
      <span className="tl-tile__title">{copy.h1}</span>
      <span className="tl-tile__line">{pageCardLine(page)}</span>
      <span className="tl-tile__where">{mode === "device" ? "Runs in your browser" : "Jokuh server · deleted within 1 hour"}</span>
    </Link>
  );
}

export function ToolPageBody({ page }: { page: ToolPage }) {
  const copy = toolPageCopy(page);
  const related = relatedPages(page);
  const usesFileRunner = page.tool.kind === "file";
  return (
    <main className="tl-page" data-tool={page.tool.id}>
      <div className="tl-shell">
        <nav className="tl-crumbs" aria-label="Breadcrumb">
          <Link to="/tools">Tools</Link>
          <span aria-hidden>/</span>
          <span>{categoryLabel(page.tool.category)}</span>
        </nav>
        <header className="tl-hero">
          <h1 className="tl-h1">{copy.h1}</h1>
          <p className="tl-intro">
            {copy.intro} {copy.runLine}
          </p>
        </header>

        <section aria-label={copy.h1}>{usesFileRunner ? <ToolRunner page={page} /> : <TextToolRunner page={page} />}</section>

        <section className="tl-section" aria-labelledby="tl-howto">
          <h2 className="tl-h2" id="tl-howto">
            {copy.howToTitle}
          </h2>
          <ol className="tl-steps">
            {copy.steps.map((step) => (
              <li className="tl-step" key={step.name}>
                <h3 className="tl-step__name">{step.name}</h3>
                <p className="tl-step__text">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="tl-section" aria-labelledby="tl-faq">
          <h2 className="tl-h2" id="tl-faq">
            Questions
          </h2>
          <div className="tl-faq">
            {copy.faq.map((item) => (
              <div className="tl-faq__item" key={item.q}>
                <h3 className="tl-faq__q">{item.q}</h3>
                <p className="tl-faq__a">{item.a}</p>
              </div>
            ))}
          </div>
        </section>

        {related.length ? (
          <section className="tl-section" aria-labelledby="tl-related">
            <h2 className="tl-h2" id="tl-related">
              Related tools
            </h2>
            <ul className="tl-grid tl-grid--3">
              {related.map((p) => (
                <li key={p.slug}>
                  <ToolTile page={p} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <PromptBarCta example={copy.promptExample} />
      </div>
    </main>
  );
}

export function PromptBarCta({ example }: { example: string }) {
  return (
    <section className="tl-cta" aria-labelledby="tl-cta-title">
      <h2 className="tl-cta__title" id="tl-cta-title">
        Do this from your prompt bar in Jokuh
      </h2>
      <p className="tl-cta__text">
        Attach a file and type what you want. Jokuh converts on your phone or computer when it can, and keeps the
        result with your files.
      </p>
      <p className="tl-cta__prompt">
        <span aria-hidden>📎</span>
        <span>“{example}”</span>
      </p>
      <div className="tl-cta__actions">
        <Link className="jk-btn jk-btn--accent jk-btn--lg" to="/download">
          Get Jokuh
        </Link>
      </div>
    </section>
  );
}
