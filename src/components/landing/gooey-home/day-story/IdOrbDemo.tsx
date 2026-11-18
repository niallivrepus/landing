import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { prefersReducedMotion, type GooScheme } from "../goo-kit";
import { IC, Icon } from "./day-story-engine";
import DayStoryOrb, { type DayStoryOrbHandle } from "./DayStoryOrb";
import type { IdPerson } from "./id-cast";

/** The Orb scene's phone stage (stage units, as in the story). */
const SW = 390;
const SH = 720;

/**
 * **Purpose:** What Go Live opens on the homepage ID section: the story's real goo Orb (`DayStoryOrb`), played in a
 * demo overlay over the page. The person's photo sits in the orb; the room fills, VIP chairs fill, reactions fly in.
 * Labelled as a demo, closes with the X, Esc or a click outside, and hands focus back to Go Live (`GooIdProfile`).
 * Nothing goes live: no camera, no network. Reduce Motion shows the filled room, still.
 */
export default function IdOrbDemo({ scheme, person, host, onClose }: { scheme: GooScheme; person: IdPerson; host: HTMLElement; onClose: () => void }) {
  const orb = useRef<DayStoryOrbHandle | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const watchRef = useRef<HTMLSpanElement>(null);
  const [k, setK] = useState(1);

  useEffect(() => {
    const fit = () => setK(Math.min(1, (window.innerWidth - 24) / SW, (window.innerHeight - 40) / SH));
    fit();
    window.addEventListener("resize", fit);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      // Keep Tab inside the dialog: the close button is its only control.
      if (e.key === "Tab") {
        e.preventDefault();
        closeRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("keydown", onKey);
      html.style.overflow = prev;
    };
  }, [onClose]);

  // Play the Orb: `paint(u)` is a pure function of time, so a clock is all it needs.
  useEffect(() => {
    const watching = (u: number) => String(Math.round(3 + 125 * Math.min(1, Math.max(0, (u - 0.4) / 4))));
    if (prefersReducedMotion()) {
      const u = 6.4;
      orb.current?.paint(u);
      if (watchRef.current) watchRef.current.textContent = watching(u);
      return undefined;
    }
    let id = 0;
    const t0 = performance.now();
    const frame = (now: number) => {
      const u = (now - t0) / 1000;
      orb.current?.paint(u);
      if (watchRef.current) watchRef.current.textContent = watching(u);
      id = requestAnimationFrame(frame);
    };
    id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, []);

  return createPortal(
    <div className="gid-orb" role="dialog" aria-modal="true" aria-label={`Go Live demo: ${person.name}`} onClick={onClose}>
      <div className="gid-orb__frame" style={{ width: SW * k, height: SH * k }} onClick={(e) => e.stopPropagation()}>
        <div className="gds gid-orb__stage" data-k={k} style={{ width: SW, height: SH, transform: `scale(${k})` }} aria-hidden>
          <DayStoryOrb
            ref={(h) => {
              orb.current = h;
              h?.paint(0);
            }}
            scheme={scheme}
            livePhoto={person.portrait}
          />
        </div>
        <div className="gid-orb__bar">
          <span className="gid-orb__live">
            <span className="gds-livebadge">LIVE</span>
            <span>
              <span ref={watchRef}>3</span> watching
            </span>
          </span>
          <span className="gid-orb__demo">Demo</span>
          <button ref={closeRef} type="button" className="gid-orb__close" onClick={onClose} aria-label="Close the Go Live demo">
            <Icon d={IC.close} size={18} stroke={2.4} />
          </button>
        </div>
        <p className="gid-orb__caption">
          {person.name} goes live in the Orb. People pull up a seat and react. Demo only, nothing is streamed.
        </p>
      </div>
    </div>,
    host,
  );
}
