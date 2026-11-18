import { memo, useEffect, useId, useRef } from "react";
import { GooFilter } from "../gooey-home/GooFilter";
import { GOO_ENV_PARAMS, inkOn, prefersReducedMotion, roleColor, splexSpec, type GooScheme } from "../gooey-home/goo-kit";
import { useGooLoop } from "../gooey-home/use-goo-loop";
import "../../../styles/off-grid-radar.css";

/**
 * **Purpose:** The `/off-grid` hero radar: a web port of the app's People nearby radar in live mode
 * (jokuh-live `Sources/gooey/goo-find-people-radar.swift` `GooFindPeopleRadar(live: true)`, shown by
 * `Sources/off-grid/off-grid-radar-views.swift` `OffGridRadarSheet`). Same stage (320 x 340, you at 160,168), same
 * ripples (a ring every 0.8 s, each growing to 150 over 2.4 s and breaking into 30 shrinking droplets, drawn only past
 * 46), the same 8 seats, spread fill order and distances, the same wake rule (a person who shows up is woken by the
 * next ring front that reaches them), the same pop spring and the same badge bead on the drop's upper right edge.
 * Splex goo via the landing's `GooFilter` (same numbers as the app's web goo).
 * **Differences from the app, on purpose:** the bitchat bead carries the plain word "bitchat" (no logo on marketing);
 * no distance or direction line (not a claim); no beaded strands to friends (friends are an online feature); one
 * direct message pulse from you to one person (never a relay chain); demo faces from `public/day-story/` (the same
 * demo people as the homepage story); the bitchat person has no photo, so an initials disc like the app's fallback.
 * **Motion:** `useGooLoop` runs it only while on screen and the tab is visible. Phones and coarse pointers: 30 fps
 * and 20 droplets per ring. Reduce Motion: one still frame, everyone awake.
 * **A11y:** decorative (`aria-hidden`); the page text says what People nearby does.
 */

const W = 320;
const H = 340;
const CX = 160;
const CY = 168;
const YOU_R = 34;
const MAX_R = 150;
const PERIOD = 2.4;
const RINGS_PER_CYCLE = 3;
const GAP = PERIOD / RINGS_PER_CYCLE;
const RING_SLOTS = 4;
const PERSON_R = 22;
const SEATS = 8;
const SEAT_DIST = [96, 124, 104, 132, 100, 128, 110, 118];
const FILL_ORDER = [0, 4, 2, 6, 1, 5, 3, 7];
const BADGE_R = 9;
const PULSE_EVERY = 4.8;
const PULSE_DUR = 0.9;
/** Reduce Motion still: a moment where the rings sit at a readable spread and everyone is awake. */
const STILL_T = 13.3;

type Person = {
  name: string;
  /** Demo face in `public/day-story/`; none = initials disc. */
  face?: string;
  /** Initials disc tint (hue degrees) when there is no face. */
  hue?: number;
  badge?: "bitchat";
  /** Seconds after the radar opens that they walk into range. */
  seen: number;
};

const PEOPLE: Person[] = [
  { name: "Maya", face: "maya", seen: 0 },
  { name: "Kenji", face: "kenji", seen: 0 },
  { name: "June", face: "june", seen: 2.6 },
  { name: "Sam", hue: 28, badge: "bitchat", seen: 5.2 },
  { name: "Leo", face: "leo", seen: 8 },
];
/** The person the message pulse goes to (Maya). */
const PULSE_TO = 0;

function seatPoint(i: number) {
  const seat = FILL_ORDER[i % SEATS];
  const a = -Math.PI / 2 + seat * ((2 * Math.PI) / SEATS) + 0.4;
  const d = SEAT_DIST[seat % SEAT_DIST.length];
  return { x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, d };
}

const NODES = PEOPLE.map((_, i) => seatPoint(i));

/** First ring emitted at or after `seen`, reaching distance d. */
function wakeTime(d: number, seen: number) {
  const emitted = seen <= 0 ? 0 : Math.ceil(seen / GAP) * GAP;
  return emitted + (d / MAX_R) * PERIOD;
}

const WAKE = PEOPLE.map((p, i) => wakeTime(NODES[i].d, p.seen));

/** What the radar is showing right now, for the claim pills under it (`OffGridRadarStage`). */
export type OffGridBeat = "nearby" | "message" | "bitchat" | "call" | "sos";
const BITCHAT_I = PEOPLE.findIndex((p) => p.badge === "bitchat");
const BEAT_HOLD = 2.4;
const AFTER_BITCHAT: OffGridBeat[] = ["call", "sos", "nearby", "bitchat"];

/**
 * Maya wakes: People nearby. The bead flies (and a moment after): Message. Sam's bitchat drop pops: Works with
 * bitchat. After that the highlight walks Call, SOS, People nearby, bitchat, interrupted by each message flight.
 */
function beatAt(t: number): OffGridBeat | null {
  if (t < WAKE[0]) return null;
  const since = t - WAKE[PULSE_TO] - 1.2;
  if (since >= 0 && since % PULSE_EVERY < PULSE_DUR + 0.9) return "message";
  const sam = WAKE[BITCHAT_I];
  if (t < sam) return "nearby";
  if (t < sam + BEAT_HOLD) return "bitchat";
  return AFTER_BITCHAT[Math.floor((t - sam - BEAT_HOLD) / BEAT_HOLD) % AFTER_BITCHAT.length];
}

/** Spring-ish pop 0 to 1 with a small overshoot (the app's `pop`). */
function pop(s: number) {
  const x = Math.max(0, s) / 0.5;
  if (x >= 1.6) return 1;
  return 1 - Math.exp(-4.5 * x) * Math.cos(x * 7);
}

const smooth = (u: number) => u * u * (3 - 2 * u);

function isLight(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(max-width: 720px), (pointer: coarse)").matches === true;
}

export function GooOffGridRadar({ scheme, onBeat }: { scheme: GooScheme; onBeat?: (beat: OffGridBeat | null) => void }) {
  const beatRef = useRef<OffGridBeat | null>(null);
  const onBeatRef = useRef(onBeat);
  onBeatRef.current = onBeat;
  const uid = useId().replace(/[:]/g, "");
  const root = useRef<HTMLDivElement>(null);
  const rings = useRef<(SVGCircleElement | null)[]>([]);
  const drops = useRef<(SVGCircleElement | null)[]>([]);
  const badges = useRef<(SVGRectElement | null)[]>([]);
  const faces = useRef<(SVGGElement | null)[]>([]);
  const labels = useRef<(SVGGElement | null)[]>([]);
  const you = useRef<SVGCircleElement>(null);
  const youFace = useRef<SVGGElement>(null);
  const pulse = useRef<SVGCircleElement>(null);
  const cfg = useRef({ perRing: 30, minDt: 0, acc: 0, still: false });

  const perRingMax = 30;

  const paint = (t: number) => {
    if (!cfg.current.still) {
      const beat = beatAt(t);
      if (beat !== beatRef.current) {
        beatRef.current = beat;
        onBeatRef.current?.(beat);
      }
    }
    const { perRing } = cfg.current;
    // Ripples: only the rings alive at t, each in its own slot of circles.
    const used = new Set<number>();
    const kLo = Math.max(0, Math.floor((t - PERIOD) / GAP));
    const kHi = Math.max(0, Math.floor(t / GAP));
    for (let k = kLo; k <= kHi; k++) {
      const ph = (t - k * GAP) / PERIOD;
      if (ph < 0 || ph >= 1) continue;
      const r = ph * MAX_R;
      const slot = k % RING_SLOTS;
      used.add(slot);
      const fade = 1 - ph;
      for (let j = 0; j < perRingMax; j++) {
        const c = rings.current[slot * perRingMax + j];
        if (!c) continue;
        if (r < 46 || j >= perRing) {
          c.setAttribute("r", "0");
          continue;
        }
        const a = (j / perRing) * Math.PI * 2 + (k % 7) * 0.3;
        c.setAttribute("cx", (CX + Math.cos(a) * r).toFixed(1));
        c.setAttribute("cy", (CY + Math.sin(a) * r).toFixed(1));
        c.setAttribute("r", (6 + 7 * fade).toFixed(2));
      }
    }
    for (let slot = 0; slot < RING_SLOTS; slot++) {
      if (used.has(slot)) continue;
      for (let j = 0; j < perRingMax; j++) rings.current[slot * perRingMax + j]?.setAttribute("r", "0");
    }

    let youR = YOU_R;
    const radii: number[] = [];
    PEOPLE.forEach((_, i) => {
      const since = t - WAKE[i];
      const awake = since >= 0;
      let r = awake ? PERSON_R * pop(since) : 0;
      if (awake && since < 0.4) youR += 3 * Math.sin((since / 0.4) * Math.PI);
      radii.push(r);
      const n = NODES[i];
      drops.current[i]?.setAttribute("r", r.toFixed(2));
      const face = faces.current[i];
      if (face) {
        const s = r > 6 ? (r * 2 - 6) / (PERSON_R * 2 - 6) : 0;
        face.setAttribute("transform", `translate(${n.x.toFixed(1)} ${n.y.toFixed(1)}) scale(${Math.max(0, s).toFixed(3)})`);
      }
      const label = labels.current[i];
      if (label) label.style.opacity = r > 14 ? "1" : "0";
      const b = badges.current[i];
      if (b) {
        const on = r > 14;
        const bx = n.x + r * 0.74;
        const by = n.y - r * 0.74;
        b.setAttribute("x", (bx - 6).toFixed(1));
        b.setAttribute("y", (by - BADGE_R).toFixed(1));
        b.setAttribute("width", on ? "40" : "0");
        b.setAttribute("height", on ? String(BADGE_R * 2) : "0");
      }
    });

    // One direct message pulse, you to Maya and back to rest: a bead necks out of you, crosses, melts into her drop.
    const pc = pulse.current;
    if (pc) {
      const since = t - WAKE[PULSE_TO] - 1.2;
      const ph = since >= 0 ? since % PULSE_EVERY : -1;
      const n = NODES[PULSE_TO];
      if (ph >= 0 && ph < PULSE_DUR && !cfg.current.still) {
        const u = smooth(ph / PULSE_DUR);
        const dx = n.x - CX;
        const dy = n.y - CY;
        const len = Math.hypot(dx, dy) || 1;
        const from = YOU_R - 4;
        const to = len - PERSON_R + 4;
        const d = from + (to - from) * u;
        pc.setAttribute("cx", (CX + (dx / len) * d).toFixed(1));
        pc.setAttribute("cy", (CY + (dy / len) * d).toFixed(1));
        pc.setAttribute("r", (5.5 + 1.5 * Math.sin(u * Math.PI)).toFixed(2));
        if (u > 0.85) {
          const bump = Math.sin(((u - 0.85) / 0.15) * Math.PI) * 3;
          drops.current[PULSE_TO]?.setAttribute("r", (radii[PULSE_TO] + bump).toFixed(2));
        }
      } else {
        pc.setAttribute("r", "0");
      }
    }

    you.current?.setAttribute("r", youR.toFixed(2));
    youFace.current?.setAttribute("transform", `translate(${CX} ${CY}) scale(${((youR * 2 - 8) / (YOU_R * 2 - 8)).toFixed(3)})`);
  };

  const { wake } = useGooLoop(root, (dt, t) => {
    const c = cfg.current;
    if (c.still) return false;
    c.acc += dt;
    if (c.acc < c.minDt) return true;
    c.acc = 0;
    paint(t);
    return true;
  });

  useEffect(() => {
    const light = isLight();
    const still = prefersReducedMotion();
    cfg.current = { perRing: light ? 20 : 30, minDt: light ? 1 / 30 - 0.002 : 0, acc: 0, still };
    if (still) paint(STILL_T);
    else {
      paint(0);
      wake();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const accent = roleColor(scheme, "accent");
  const base = roleColor(scheme, "base");
  const knob = roleColor(scheme, "knob");
  const ink = inkOn(scheme, "base");
  const knobInk = scheme === "dark" ? "#ffffff" : "#3c2d14";
  const fid = `og-goo-${uid}`;
  const clipYou = `og-cy-${uid}`;
  const clipP = `og-cp-${uid}`;
  const faceR = PERSON_R - 3;
  const youFaceR = YOU_R - 4;

  return (
    <div ref={root} className="og-radar" aria-hidden>
      <svg viewBox={`0 0 ${W} ${H}`} className="og-radar__svg">
        <defs>
          <GooFilter id={fid} x={0} y={0} width={W} height={H} spec={splexSpec(scheme)} params={GOO_ENV_PARAMS} />
          <clipPath id={clipYou}>
            <circle cx={0} cy={0} r={youFaceR} />
          </clipPath>
          <clipPath id={clipP}>
            <circle cx={0} cy={0} r={faceR} />
          </clipPath>
        </defs>
        <g filter={`url(#${fid})`}>
          {Array.from({ length: RING_SLOTS * perRingMax }, (_, i) => (
            <circle key={`r${i}`} ref={(el) => { rings.current[i] = el; }} cx={CX} cy={CY} r={0} fill={accent} />
          ))}
          <circle ref={pulse} cx={CX} cy={CY} r={0} fill={accent} />
          {PEOPLE.map((p, i) => (
            <circle key={`d${p.name}`} ref={(el) => { drops.current[i] = el; }} cx={NODES[i].x} cy={NODES[i].y} r={0} fill={base} />
          ))}
          {PEOPLE.map((p, i) =>
            p.badge ? (
              <rect key={`b${p.name}`} ref={(el) => { badges.current[i] = el; }} x={0} y={0} width={0} height={0} rx={BADGE_R} fill={knob} />
            ) : null,
          )}
          <circle ref={you} cx={CX} cy={CY} r={YOU_R} fill={accent} />
        </g>
        <g ref={youFace} transform={`translate(${CX} ${CY})`}>
          <image href="/day-story/you.webp" x={-youFaceR} y={-youFaceR} width={youFaceR * 2} height={youFaceR * 2} clipPath={`url(#${clipYou})`} preserveAspectRatio="xMidYMid slice" />
        </g>
        {PEOPLE.map((p, i) => (
          <g key={`f${p.name}`} ref={(el) => { faces.current[i] = el; }} transform={`translate(${NODES[i].x} ${NODES[i].y}) scale(0)`}>
            {p.face ? (
              <image href={`/day-story/${p.face}.webp`} x={-faceR} y={-faceR} width={faceR * 2} height={faceR * 2} clipPath={`url(#${clipP})`} preserveAspectRatio="xMidYMid slice" />
            ) : (
              <>
                <circle r={faceR} fill={`hsl(${p.hue ?? 210} 70% ${scheme === "dark" ? 42 : 62}%)`} />
                <text y={5} textAnchor="middle" className="og-radar__initials">
                  {p.name.slice(0, 1)}
                </text>
              </>
            )}
          </g>
        ))}
        {PEOPLE.map((p, i) => {
          const n = NODES[i];
          return (
            <g key={`l${p.name}`} ref={(el) => { labels.current[i] = el; }} className="og-radar__label" style={{ opacity: 0 }}>
              <text x={n.x} y={n.y + 38} textAnchor="middle" fill={ink} className="og-radar__name">
                {p.name}
              </text>
              {p.badge ? (
                <text x={n.x + PERSON_R * 0.74 + 14} y={n.y - PERSON_R * 0.74 + 3.5} textAnchor="middle" fill={knobInk} className="og-radar__badge">
                  bitchat
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Memoised so the pills lighting up never re-render the radar. */
export default memo(GooOffGridRadar);
