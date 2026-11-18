import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { GooScheme } from "../goo-kit";

const GooTownLive = lazy(() => import("./GooTownLive"));

/** Only the lines the brief allows for towns (jokuh-live `docs/gtm/landing-depth-brief.md` "Towns (where)"). */
const TOWN_POINTS = ["Meet in your town, with a tap.", "Ask OO in Town Hall what you missed.", "Your town has a memory."] as const;

/**
 * **Purpose:** The homepage "where" section: "Build your town." in one centered column, with the live goo town in
 * journey mode (Chat, Town Hall, Calls; `GooTownLive journey`) as the centerpiece. The town's chunk loads when the
 * section is within ~600 px of the viewport; a box of the same shape holds the space until then.
 * **Claims (brief, 2026-11-18, for the next TestFlight; goes live with that build):** Build your town, one town for
 * your community and your team; every room is a building; meet in your town with a tap; ask OO in Town Hall what you
 * missed; your town has a memory. Never the invite journey ("Get the app", "Ask to join", one-tap invites).
 */
export function GooTownJourneySection({ scheme }: { scheme: GooScheme }) {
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
  const hold = <div className="gh-town__hold" />;
  return (
    <section id="town" className="gh-feature gh-town" aria-labelledby="gh-town-title" style={{ "--gh-accent": "#21dc11" } as React.CSSProperties}>
      <div className="gh-feature__copy gh-reveal">
        <div className="gh-eyebrow gh-slab gh-slab--pill">
          <span aria-hidden className="gh-eyebrow__dot" />
          Towns
        </div>
        <h2 id="gh-town-title" className="gh-feature__title">
          Build your town.
        </h2>
        <p className="gh-feature__body">One town for your community and your team. Every room is a building.</p>
      </div>
      <div ref={ref} className="gh-town__stage gh-reveal gh-reveal--squish">
        {near ? (
          <Suspense fallback={hold}>
            <GooTownLive scheme={scheme} journey />
          </Suspense>
        ) : (
          hold
        )}
      </div>
      <ul className="gh-feature__points">
        {TOWN_POINTS.map((p) => (
          <li key={p} className="gh-slab gh-slab--pill">
            {p}
          </li>
        ))}
      </ul>
      <p className="gh-feature__caption">A Jokuh town in the Gooey design, animated with demo people.</p>
    </section>
  );
}
