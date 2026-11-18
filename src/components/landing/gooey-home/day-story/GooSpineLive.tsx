import { useEffect, useRef, useState } from "react";
import { JokuhOO } from "../../../brand/JokuhOO";
import { prefersReducedMotion, type GooScheme } from "../goo-kit";
import { useGooLoop } from "../use-goo-loop";
import DaySpine, { type DaySpineHandle } from "./DaySpine";
import "../../../../styles/day-story.css";

const H = 600;
/** The unfurl runs to here (`DaySpine` mode `home`: today opens by 0.8, the last row lands by ~1.9). */
const END = 2;

/**
 * **Purpose:** The homepage Spine section's centerpiece: the app's Gooey Spine on one centred cord (`DaySpine` mode
 * `home`, the story's port of the app's cord + rib cage), under the day pill and OO's Today brief, with the mood
 * check-in in the corner ("How are you?", which the app puts on the hour rail on today). When the section comes into
 * view, today unfurls into its hours and the day's rows land one by one; the now marker breathes. It runs only on
 * screen with the tab visible (`useGooLoop`) and then rests. Reduce Motion: the finished day, still.
 * Demo data only (the homepage's demo people). Decorative (`aria-hidden`); the section copy says what Spine does.
 */
export default function GooSpineLive({ scheme }: { scheme: GooScheme }) {
  const root = useRef<HTMLDivElement>(null);
  const spine = useRef<DaySpineHandle>(null);
  const u = useRef(0);
  /** The breathing now marker and mood bead run only while the section is on screen. */
  const [onScreen, setOnScreen] = useState(false);
  const { wake } = useGooLoop(root, (dt) => {
    u.current = Math.min(END, u.current + dt / 2.2);
    spine.current?.paint("home", u.current);
    return u.current < END;
  });
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const vis = new IntersectionObserver((entries) => setOnScreen(entries[entries.length - 1]?.isIntersecting ?? false));
    vis.observe(el);
    return () => vis.disconnect();
  }, []);
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    if (prefersReducedMotion()) {
      u.current = END;
      spine.current?.paint("home", END);
      return undefined;
    }
    spine.current?.paint("home", 0);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        wake();
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scheme]);

  return (
    <div ref={root} className={`gh-spinelive${onScreen ? " is-live" : ""}`} aria-hidden>
      <div className="gh-spinelive__day gh-slab gh-slab--pill">
        <strong>Mon, Oct 19</strong>
        <small>Busy Monday</small>
      </div>
      <div className="gh-spinelive__brief gh-slab">
        <p className="gh-spinelive__kicker">
          <JokuhOO size={18} /> Today&apos;s Brief
        </p>
        <p className="gh-spinelive__line">A walk done, Design sync at 10 and lunch at noon. It&apos;s June&apos;s birthday tonight.</p>
      </div>
      <div className="gh-spinelive__cord">
        <DaySpine ref={spine} scheme={scheme} mode="home" height={H} />
        <div className="gh-spinelive__mood">
          <span className="gh-spinelive__moodbead" />
          <span>How are you?</span>
        </div>
      </div>
    </div>
  );
}
