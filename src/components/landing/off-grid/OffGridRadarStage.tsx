import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { GooScheme } from "../gooey-home/goo-kit";
import type { OffGridBeat } from "./GooOffGridRadar";
import { OFF_GRID_BEAT_PILLS } from "./off-grid-content";
import "../../../styles/off-grid-radar.css";

const GooOffGridRadar = lazy(() => import("./GooOffGridRadar"));

/**
 * **Purpose:** The centered off-grid centerpiece, shared by the homepage section and the `/off-grid` hero: the People
 * nearby goo radar, then one centered row of claim pills where the pill for what the radar is showing lights up
 * (Maya walks in: People nearby; the bead flies: Message with no internet; Sam's bitchat drop: Works with bitchat;
 * then Call and SOS in turn). The row is plain text that is always all there, so screen readers get every claim and
 * the highlight is visual only. Reduce Motion: no highlight, a still row.
 * The radar's chunk loads when the stage is within ~600 px of the viewport; an empty box of the same size holds the
 * space until then. Once mounted it runs only on screen with the tab visible (`useGooLoop`).
 * **Connects to:** `GooOffGridRadar.tsx`, `off-grid-content.ts` (`OFF_GRID_BEAT_PILLS`), `styles/off-grid-radar.css`.
 */
export function OffGridRadarStage({ scheme, caption, note }: { scheme: GooScheme; caption: string; note?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [beat, setBeat] = useState<OffGridBeat | null>(null);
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

  const hold = <div className="og-stage__hold" />;
  return (
    <div className="og-stage">
      <div ref={ref} className="og-stage__radar">
        {near ? (
          <Suspense fallback={hold}>
            <GooOffGridRadar scheme={scheme} onBeat={setBeat} />
          </Suspense>
        ) : (
          hold
        )}
      </div>
      <ul className="og-stage__pills" aria-label="What works with no internet">
        {OFF_GRID_BEAT_PILLS.map((p) => (
          <li key={p.id} className={`gh-slab gh-slab--pill${beat === p.id ? " is-on" : ""}`}>
            {p.label}
          </li>
        ))}
      </ul>
      {note ? <p className="og-stage__note">{note}</p> : null}
      <p className="og-stage__caption">{caption}</p>
    </div>
  );
}
