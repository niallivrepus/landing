/**
 * **Purpose:** `/off-grid` ("Off the grid"): what Jokuh does with no internet, on the Gooey homepage material
 * (`.gh` slabs, pills, beads, scroll reveal). Its own page rather than a homepage section because the homepage only
 * carries pillars that are in the public app today, and off-grid is not in a public build yet. The route is unlisted
 * (`config/hidden-routes.ts`) so it can be reviewed by URL; once a public build ships it, link it from the homepage.
 * One centered column throughout (Sean, 2026-11-18: focus the middle, no side bars). The hero's centerpiece is a live
 * port of the app's People nearby goo radar with claim pills that light up as it plays (`OffGridRadarStage`), on demo
 * people; below it everything is a centered stack. No app screens until device captures exist (`OFF_GRID_TODO_CAPTURES`).
 * **Connects to:** `components/landing/off-grid/off-grid-content.ts` (all copy + claim rules), `styles/gooey-home.css`,
 * `styles/off-grid.css`, `SiteFooter`, `KNOWN_SPA_PREFIXES` in `server/static-middleware.ts`, route in `App.tsx`.
 */
import { guide } from "../data/off-grid-guide";
import { useTheme } from "@jokuh/gooey";
import { ArrowLeft, LifeBuoy, MessageCircle, Mic, PhoneCall, Radar, RefreshCw } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { MarketingPageFrame } from "../components/system";
import { SiteFooter } from "../components/SiteFooter";
import {
  OFF_GRID_COPY as C,
  OFF_GRID_LEAD,
  OFF_GRID_MORE,
  type OffGridIcon,
  type OffGridItem,
} from "../components/landing/off-grid/off-grid-content";
import { OffGridRadarStage } from "../components/landing/off-grid/OffGridRadarStage";
import { GET_JOKUH_HREF } from "../components/landing/gooey-home/GetJokuh";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import "../styles/gooey-home.css";
import "../styles/off-grid.css";

const ICONS: Record<OffGridIcon, ReactNode> = {
  call: <PhoneCall size={20} strokeWidth={1.8} aria-hidden />,
  sos: <LifeBuoy size={20} strokeWidth={1.8} aria-hidden />,
  radar: <Radar size={20} strokeWidth={1.8} aria-hidden />,
  catchup: <RefreshCw size={20} strokeWidth={1.8} aria-hidden />,
  message: <MessageCircle size={20} strokeWidth={1.8} aria-hidden />,
  live: <Mic size={20} strokeWidth={1.8} aria-hidden />,
};

/** Same reveal as the homepage: `.gh-reveal` gets `is-in` as it scrolls in (Reduce Motion: shown at once, CSS). */
function useReveal(root: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const items = Array.from(el.querySelectorAll<HTMLElement>(".gh-reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

function Card({ item, index, size }: { item: OffGridItem; index: number; size: "lead" | "more" }) {
  return (
    <article
      className={`og-card og-card--${size} gh-slab gh-reveal gh-reveal--squish`}
      style={{ transitionDelay: `${index * 70}ms` }}
    >
      <span className="og-card__icon gh-bead">{ICONS[item.icon]}</span>
      <h3 className="og-card__title">{item.title}</h3>
      <p className="og-card__body">{item.body}</p>
    </article>
  );
}

export function OffGridPage() {
  useDocumentTitle(C.documentTitle);
  const { resolvedTheme } = useTheme();
  const scheme = resolvedTheme === "light" ? "light" : "dark";
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);

  return (
    <MarketingPageFrame theme={scheme} footer={null}>
      <div ref={root} className="gh og" data-scheme={scheme}>
        <nav className="og-top" aria-label="Back">
          <Link to="/" className="og-back gh-slab gh-slab--pill">
            <ArrowLeft size={16} strokeWidth={2} aria-hidden />
            Jokuh
          </Link>
        </nav>

        <header className="og-hero" aria-labelledby="og-title">
          <div className="og-hero__copy">
            <div className="gh-eyebrow gh-slab gh-slab--pill gh-reveal">
              <span aria-hidden className="gh-eyebrow__dot" />
              {C.eyebrow}
            </div>
            <h1 id="og-title" className="og-hero__title gh-reveal">
              {C.headline}
            </h1>
            <p className="og-hero__lede gh-reveal">{C.lede}</p>
          </div>
          <div className="og-hero__stage gh-reveal gh-reveal--squish">
            <OffGridRadarStage scheme={scheme} caption={C.radarCaption} />
          </div>
        </header>

        <section className="og-section" aria-label="What Jokuh does off the grid">
          <div className="og-grid og-grid--lead">
            {OFF_GRID_LEAD.map((item, i) => (
              <Card key={item.title} item={item} index={i} size="lead" />
            ))}
          </div>
          <div className="og-grid og-grid--more">
            {OFF_GRID_MORE.map((item, i) => (
              <Card key={item.title} item={item} index={i} size="more" />
            ))}
          </div>
        </section>

        <section className="og-mesh gh-reveal" aria-labelledby="og-mesh-title">
          <h2 id="og-mesh-title" className="og-mesh__title">
            {C.meshTitle}
          </h2>
          <p className="og-mesh__body">{C.meshBody}</p>
        </section>

        <section className="og-section" aria-labelledby="og-bitchat-title">
          <div className="og-bitchat gh-slab gh-reveal">
            <h2 id="og-bitchat-title" className="og-bitchat__title">
              {C.bitchatTitle}
            </h2>
            <p className="og-bitchat__body">{C.bitchatBody}</p>
          </div>
          <p className="og-fine gh-reveal">{C.fine}</p>
        </section>

        <section className="og-guide" aria-labelledby="guide-heading">
          <h2 id="guide-heading">Off-grid communications</h2>
          {guide.map(({ title, body, link, label }) => (
            <details key={title} name="guide">
              <summary>{title}</summary>
              <p>{body}</p>
              {link && <a href={link}>{label} →</a>}
            </details>
          ))}
        </section>

        <section className="gh-final gh-reveal" aria-labelledby="og-final-title">
          <h2 id="og-final-title" className="gh-final__title">
            {C.finalTitle}
          </h2>
          <a className="gh-go gh-go--md" href={GET_JOKUH_HREF}>
            Download Jokuh
          </a>
        </section>

        <SiteFooter scheme={scheme} />
      </div>
    </MarketingPageFrame>
  );
}
