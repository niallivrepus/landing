import { useTheme } from "@jokuh/gooey";
import { useLocation } from "react-router-dom";
import { Fingerprint, Lock, ShieldCheck } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { LANDING_HERO_HEADLINE } from "../../../data/landing-hero-copy";
import { GetJokuhButton, GetJokuhSheet, PlatformLinks, openGetJokuh } from "./GetJokuh";
import { GooHero } from "./GooHero";
import { GooScrollMerge } from "./GooScrollMerge";
import { DayStoryScroll } from "./day-story/DayStoryScroll";
import { GOO_FEATURES, JOURNEY, type GooFeature, type JourneyStepId } from "./gooey-home-content";
import { GooJourneyThread } from "./GooJourneyThread";
import { GooTownJourneySection } from "./town/GooTownJourneySection";
import type { GooScheme } from "./goo-kit";
import { JokuhOO } from "../../brand/JokuhOO";
import { OFF_GRID_HOME } from "../off-grid/off-grid-content";
import { OffGridRadarStage } from "../off-grid/OffGridRadarStage";
import { SiteFooter } from "../../SiteFooter";
import { SiteLink } from "../../SiteLink";
import "../../../styles/gooey-home.css";

export const GOOEY_HOME_VALUE_LINE =
  "Calls, texts, your memories and your money, in one private app. OO helps with all of it.";

/** Adds `is-in` to `.gh-reveal` children as they enter (one observer for the page). Reduce Motion: shown at once (CSS). */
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
      { rootMargin: "0px 0px -12% 0px", threshold: 0.08 },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

function Shot({ name, alt, eager }: { name: string; alt: string; eager?: boolean }) {
  const loading = eager ? "eager" : "lazy";
  return (
    <figure className="gh-phone">
      {/* Both themes are in the page; CSS shows one, and a hidden lazy image is never fetched. */}
      <img className="gh-phone__img gh-only-dark" src={`/gooey-home/captures/${name}-dark.webp`} alt={alt} width={360} height={780} loading={loading} decoding="async" />
      <img className="gh-phone__img gh-only-light" src={`/gooey-home/captures/${name}-light.webp`} alt={alt} width={360} height={780} loading={loading} decoding="async" />
    </figure>
  );
}

const GooOopolisLive = lazy(() => import("./GooOopolisLive"));
const GooIdProfile = lazy(() => import("./day-story/GooIdProfile"));
const GooSpineLive = lazy(() => import("./day-story/GooSpineLive"));

/**
 * A live centerpiece (the real ID page shared with the story, or the Spine cord), loaded when its section is within
 * ~600 px of the viewport; an empty box of the same shape holds the space until then.
 */
function LiveCenter({ scheme, kind }: { scheme: GooScheme; kind: "profile" | "spine" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const hold = <div className={kind === "profile" ? "gh-idprof__hold" : "gh-spinelive__hold"} />;
  return (
    <div ref={ref} className="gh-idprof-wrap">
      {near ? (
        <Suspense fallback={hold}>
          {kind === "profile" ? <GooIdProfile scheme={scheme} /> : <GooSpineLive scheme={scheme} />}
        </Suspense>
      ) : (
        hold
      )}
    </div>
  );
}
/**
 * "Off the grid": one centered column, the way the app focuses the middle of the screen. Eyebrow, headline, one-line
 * lede, then the People nearby goo radar (the page's only one, lazy) with the claim pills that light up as it plays,
 * one plain bitchat line and "See how it works" (`/off-grid`). Claims and words: `off-grid/off-grid-content.ts`.
 */
function OffGridSection({ scheme }: { scheme: GooScheme }) {
  const c = OFF_GRID_HOME;
  return (
    <section id="off-grid" className="gh-offgrid" aria-labelledby="gh-off-grid-title" style={{ "--gh-accent": "#2c81ff" } as React.CSSProperties}>
      <div className="gh-offgrid__head gh-reveal">
        <div className="gh-eyebrow gh-slab gh-slab--pill">
          <span aria-hidden className="gh-eyebrow__dot" />
          {c.eyebrow}
        </div>
        <h2 id="gh-off-grid-title" className="gh-offgrid__title">
          {c.title}
        </h2>
        <p className="gh-offgrid__body">{c.body}</p>
      </div>
      <div className="gh-offgrid__stage gh-reveal gh-reveal--squish">
        <OffGridRadarStage scheme={scheme} note={c.bitchat} caption="People nearby in Jokuh's Gooey design, animated with demo people." />
      </div>
      <SiteLink href={c.link.href} className="gh-link gh-offgrid__link">
        {c.link.label}
      </SiteLink>
    </section>
  );
}

/**
 * The live OOpolis, loaded when the section is within ~600 px of the viewport; until then (and while its chunk loads)
 * the static capture holds the space.
 */
function LiveOopolis({ scheme, name, alt }: { scheme: GooScheme; name: string; alt: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || near) return undefined;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setNear(true);
        io.disconnect();
      }
    }, { rootMargin: "600px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, [near]);
  const still = <Shot name={name} alt={alt} />;
  return (
    <div ref={ref}>
      {near ? (
        <Suspense fallback={still}>
          <GooOopolisLive scheme={scheme} alt={alt} />
        </Suspense>
      ) : (
        still
      )}
    </div>
  );
}

/** One pillar, one centered column: eyebrow, title, body and points, then the real Gooey screens as the centerpiece. */
function FeatureSection({ f, scheme }: { f: GooFeature; scheme: GooScheme }) {
  return (
    <section id={f.id} className="gh-feature" aria-labelledby={`gh-${f.id}-title`} style={{ "--gh-accent": f.accent } as React.CSSProperties}>
      <div className="gh-feature__copy gh-reveal">
        <div className="gh-eyebrow gh-slab gh-slab--pill">
          {f.id === "oo" ? <JokuhOO size={20} /> : <span aria-hidden className="gh-eyebrow__dot" />}
          {f.corner}
        </div>
        <h2 id={`gh-${f.id}-title`} className="gh-feature__title">
          {f.title}
        </h2>
        <p className="gh-feature__body">{f.body}</p>
        <ul className="gh-feature__points">
          {f.points.map((p) => (
            <li key={p} className="gh-slab gh-slab--pill">
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div className="gh-feature__media">
        {f.live === "profile" || f.live === "spine" ? (
          <LiveCenter scheme={scheme} kind={f.live} />
        ) : (
          <div className={`gh-feature__shots gh-feature__shots--${f.shots.length}`}>
            {f.shots.map((s, i) => (
              <div key={s.name} className="gh-reveal gh-reveal--squish" style={{ transitionDelay: `${i * 90}ms` }}>
                {f.live === "oopolis" ? <LiveOopolis scheme={scheme} name={s.name} alt={s.alt} /> : <Shot name={s.name} alt={s.alt} />}
              </div>
            ))}
          </div>
        )}
        <p className="gh-feature__caption">{f.live === "profile" ? "Jokuh's Gooey design, animated with demo people and demo data." : f.live === "oopolis" || f.live === "spine" ? "Jokuh's Gooey design, animated with demo data." : "Jokuh's Gooey design, shown with demo data."}</p>
      </div>
    </section>
  );
}

const TRUST = [
  {
    icon: <Lock size={20} strokeWidth={1.8} aria-hidden />,
    title: "End-to-end encrypted messages",
    body: "Messages are encrypted on your device before they're sent. OO reads along in chats to help, and you can turn that off in Settings.",
  },
  {
    icon: <Fingerprint size={20} strokeWidth={1.8} aria-hidden />,
    title: "Sign in with a passkey",
    body: "Your face or fingerprint unlocks Jokuh. There's no password to steal or phish.",
  },
  {
    icon: <ShieldCheck size={20} strokeWidth={1.8} aria-hidden />,
    title: "A privacy-first wallet",
    body: "Zcash comes first, and your private balance stays hidden until you choose to see it.",
  },
];

function TrustSection() {
  return (
    <section className="gh-trust" aria-labelledby="gh-trust-title">
      <h2 id="gh-trust-title" className="gh-trust__title gh-reveal">
        Private by design.
      </h2>
      <div className="gh-trust__grid">
        {TRUST.map((t, i) => (
          <article key={t.title} className="gh-trust__card gh-slab gh-reveal gh-reveal--squish" style={{ transitionDelay: `${i * 80}ms` }}>
            <span className="gh-trust__icon gh-bead">{t.icon}</span>
            <h3>{t.title}</h3>
            <p>{t.body}</p>
          </article>
        ))}
      </div>
      <p className="gh-trust__fine gh-reveal">
        Messages are encrypted on your device. OO can read the chats it's in unless you turn it off. See exactly what is
        and isn't covered on our{" "}
        <SiteLink href="/security">security</SiteLink> and <SiteLink href="/privacy">privacy</SiteLink> pages.
      </p>
    </section>
  );
}

/** One moment of the day: the thread line that hands off to it, then its section. */
function JourneyStep({ id, scheme, thread }: { id: JourneyStepId; scheme: GooScheme; thread: React.ReactNode }) {
  const feature = GOO_FEATURES.find((f) => f.id === id);
  return (
    <>
      {thread}
      {feature ? <FeatureSection f={feature} scheme={scheme} /> : null}
      {id === "town" ? <GooTownJourneySection scheme={scheme} /> : null}
      {id === "off-grid" ? <OffGridSection scheme={scheme} /> : null}
      {id === "trust" ? <TrustSection /> : null}
    </>
  );
}

/**
 * **Purpose:** The Gooey homepage (`/`): the app's home on the web (goo corner frame, Nexus, frozen Glyph mark,
 * "Ask OO…" with the live signed-out OO chat, Get Jokuh), then one section per pillar with real Gooey screens, an
 * accurate trust strip, a closing CTA and the one-line site footer (`SiteFooter`). Mobile-first; no heavy JS on first paint (goo loops run
 * only while something moves and is on screen; captures are lazy WebP).
 * **Connects to:** `pages/Home.tsx`, `gooey-home-content.ts`, `styles/gooey-home.css`, `GooHero`, `GooScrollMerge`.
 */
export function GooeyHome() {
  const { resolvedTheme } = useTheme();
  const scheme: GooScheme = resolvedTheme === "light" ? "light" : "dark";
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);

  // `/?get=1` (where `/download`, the footer's Download and pages without a sheet send people) opens Get Jokuh, on
  // arrival and when the visitor is already home and taps the footer's Download (a new navigation, nothing remounts).
  // The sheet is a child, so its open listener is registered before this effect runs.
  const { key: navKey } = useLocation();
  useEffect(() => {
    const url = new URL(window.location.href);
    const get = url.searchParams.get("get");
    if (get !== "1" && get !== "android") return;
    url.searchParams.delete("get");
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
    // `/android` (server 302) lands here as `?get=android`: open the sheet on the Android tab.
    openGetJokuh(get === "android" ? "android" : undefined);
  }, [navKey]);

  return (
    <div ref={root} className="gh" data-scheme={scheme}>
      <GooHero scheme={scheme} headline={LANDING_HERO_HEADLINE} valueLine={GOOEY_HOME_VALUE_LINE} />

      <DayStoryScroll scheme={scheme} />

      <GooScrollMerge scheme={scheme} />

      <div className="gh-intro gh-reveal">
        <h2 className="gh-intro__title">Everything you do with your people, in one place.</h2>
        <p className="gh-intro__body">Follow one day: who you are with, when it happens and where you meet. Or tap a corner above to jump in.</p>
      </div>

      {JOURNEY.map((step) => (
        <JourneyStep key={step.id} id={step.id} scheme={scheme} thread={<GooJourneyThread thread={step.thread} />} />
      ))}

      <GooScrollMerge scheme={scheme} tint="go" />

      <section className="gh-final gh-reveal" aria-labelledby="gh-final-title">
        <JokuhOO size={64} label="OO" />
        <h2 id="gh-final-title" className="gh-final__title">
          Say hi to OO.
        </h2>
                <GetJokuhButton />
        <PlatformLinks />
      </section>

      <SiteFooter scheme={scheme} />
      <GetJokuhSheet />
    </div>
  );
}
