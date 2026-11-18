import { lazy, Suspense, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { GooFilter } from "../GooFilter";
import {
  GOO_ENV_PARAMS,
  MAX_FRAME_DT,
  prefersReducedMotion,
  roleColor,
  splexSpec,
  springSettled,
  springStep,
  viscositySpring,
  type GooScheme,
  type Spring,
} from "../goo-kit";
import { Icon } from "./day-story-engine";
import { ID_CAST, packPods, type Box, type PodKey } from "./id-cast";
import { PORTRAIT_N, PORTRAIT_W, POD_KEYS, ProfilePodsGrid, personImages, type ProfileItemProps } from "./ProfilePodsGrid";
import "../../../../styles/day-story.css";

const IdOrbDemo = lazy(() => import("./IdOrbDemo"));

/**
 * A piece of the ID page in stage units. Pods (`pod` set) get no geometry here: the section's spring loop owns their
 * box so they can glide to a new slot (and drip goo behind them) without React resetting them mid-move.
 */
function LiveItem({ x, y, w, h, className, pod, children }: ProfileItemProps) {
  return (
    <div className={`gds-i${className ? ` ${className}` : ""}`} data-pod={pod} style={pod ? undefined : { left: x, top: y, width: w, height: h }}>
      {children}
    </div>
  );
}

/** The stage box each layout needs (stage units): the desktop bento reaches past the 390 column on both sides. */
const BOX = {
  wide: { x: -112, w: 608, h: 690 },
  narrow: { x: 0, w: 390, h: 760 },
} as const;

/** How long each arrangement holds before the pods re-arrange (ms); the last one hands over to the next person. */
const HOLD_MS = 3400;
const SWAP_MS = 280;
/** Calm goo: well damped boxes, and a softer spring for the drip bead that trails a moving pod. */
const BOX_SPRING = viscositySpring(70);
const LAG_SPRING = viscositySpring(92);
const FADE_SPRING = viscositySpring(80);

type PodState = { b: [Spring, Spring, Spring, Spring]; lag: [Spring, Spring]; o: Spring; to: Box; on: boolean };

const sp = (x: number): Spring => ({ x, v: 0 });
const springs4 = (b: Box): PodState["b"] => [sp(b[0]), sp(b[1]), sp(b[2]), sp(b[3])];
const centre = (b: Box): PodState["lag"] => [sp(b[0] + b[2] / 2), sp(b[1] + b[3] / 2)];

/**
 * **Purpose:** The homepage ID section's centerpiece: the same ID page the "A day with Jokuh" story shows
 * (`ProfilePodsGrid`), alive. Demo people take turns (`id-cast.ts`: traveler, designer, founder, farmer, therapist),
 * each with their own pods, and the pods glide between bento slots to show the page is yours to arrange. Every pod
 * has a goo bead under it that trails it while it moves and hides under it at rest, so pods drip into place (never
 * welded to a neighbour). Go Live opens the demo Orb (`IdOrbDemo`, the story's real goo Orb). Desktop bento at
 * 600 px and up, the phone stack below; scales to the column. Reduce Motion: no auto play and no gliding; the person
 * buttons still switch. Auto play pauses off screen, while the Orb is open, and on Pause.
 */
export default function GooIdProfile({ scheme }: { scheme: GooScheme }) {
  const uid = useId().replace(/[:]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const goLiveRef = useRef<HTMLButtonElement>(null);
  const [width, setWidth] = useState(0);
  const [seen, setSeen] = useState(false);
  const [onScreen, setOnScreen] = useState(false);
  const [reduced, setReduced] = useState(() => prefersReducedMotion());
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [pi, setPi] = useState(0);
  const [step, setStep] = useState(0);
  const [swapping, setSwapping] = useState(false);
  const [orbOpen, setOrbOpen] = useState(false);
  const [host, setHost] = useState<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    setHost((el.closest(".gh") as HTMLElement | null) ?? document.body);
    const ro = new ResizeObserver((entries) => setWidth(entries[entries.length - 1]?.contentRect.width ?? 0));
    ro.observe(el);
    const io = new IntersectionObserver(
      (entries) => {
        const on = entries.some((e) => e.isIntersecting);
        setOnScreen(on);
        if (on) setSeen(true);
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const onMq = () => {
      setReduced(mq!.matches);
      if (mq!.matches) setPlaying(false);
    };
    mq?.addEventListener?.("change", onMq);
    return () => {
      ro.disconnect();
      io.disconnect();
      mq?.removeEventListener?.("change", onMq);
    };
  }, []);

  const wide = width >= 600;
  const box = wide ? BOX.wide : BOX.narrow;
  const k = width > 0 ? Math.min(1.15, width / box.w) : 0;
  const [px, py, pw, ph, pr] = wide ? PORTRAIT_W : PORTRAIT_N;
  const person = ID_CAST[pi]!;
  const boxes = useMemo(() => packPods(person.steps[step % person.steps.length]!, wide), [person, step, wide]);

  // Switch person: fade the faces out, swap the data (the pods re-pack and glide), fade back in.
  const timers = useRef<number[]>([]);
  const switchTo = useCallback((next: number) => {
    timers.current.forEach((t) => window.clearTimeout(t));
    for (const src of personImages(ID_CAST[next]!)) {
      const img = new Image();
      img.src = src;
    }
    setSwapping(true);
    timers.current = [
      window.setTimeout(() => {
        setPi(next);
        setStep(0);
      }, SWAP_MS),
      window.setTimeout(() => setSwapping(false), SWAP_MS + 80),
    ];
  }, []);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  // Auto play: step through this person's arrangements, then hand over to the next person.
  useEffect(() => {
    if (!playing || reduced || !onScreen || orbOpen || swapping || k === 0) return undefined;
    const t = window.setTimeout(() => {
      if (step < person.steps.length - 1) setStep(step + 1);
      else switchTo((pi + 1) % ID_CAST.length);
    }, HOLD_MS);
    return () => window.clearTimeout(t);
  }, [playing, reduced, onScreen, orbOpen, swapping, k, step, pi, person, switchTo]);

  // ── The pods' spring loop: boxes glide, goo beads trail, a pod without a slot fades out where it was. ──
  const pods = useRef(new Map<PodKey, PodState>());
  const raf = useRef(0);
  const lastWide = useRef(wide);

  const write = useCallback(() => {
    const stage = stageRef.current;
    const svg = svgRef.current;
    if (!stage || !svg) return;
    for (const key of POD_KEYS) {
      const s = pods.current.get(key);
      const el = stage.querySelector<HTMLElement>(`[data-pod="${key}"]`);
      if (!s || !el) continue;
      const body = svg.querySelector<SVGRectElement>(`[data-goo="${key}"]`);
      const bead = svg.querySelector<SVGCircleElement>(`[data-drip="${key}"]`);
      const [x, y, w, h] = s.b.map((v) => v.x) as Box;
      const o = Math.max(0, Math.min(1, s.o.x));
      el.style.left = `${x.toFixed(2)}px`;
      el.style.top = `${y.toFixed(2)}px`;
      el.style.width = `${Math.max(0, w).toFixed(2)}px`;
      el.style.height = `${Math.max(0, h).toFixed(2)}px`;
      el.style.opacity = o.toFixed(3);
      el.style.transform = o < 0.999 ? `scale(${(0.7 + 0.3 * o).toFixed(3)})` : "";
      el.style.visibility = o < 0.01 ? "hidden" : "visible";
      // The goo body sits inset under the tile; the drip bead trails the tile's centre while it moves.
      const ins = 14;
      if (body) {
        const bw = Math.max(0, w - ins * 2) * o;
        const bh = Math.max(0, h - ins * 2) * o;
        body.setAttribute("x", (x + w / 2 - bw / 2).toFixed(1));
        body.setAttribute("y", (y + h / 2 - bh / 2).toFixed(1));
        body.setAttribute("width", bw.toFixed(1));
        body.setAttribute("height", bh.toFixed(1));
        body.setAttribute("rx", (Math.min(bw, bh) * 0.3).toFixed(1));
      }
      if (bead) {
        const d = Math.hypot(s.lag[0].x - (x + w / 2), s.lag[1].x - (y + h / 2));
        bead.setAttribute("cx", s.lag[0].x.toFixed(1));
        bead.setAttribute("cy", s.lag[1].x.toFixed(1));
        bead.setAttribute("r", (Math.min(30, d * 0.35) * o).toFixed(1));
      }
    }
  }, []);

  const tick = useCallback(() => {
    if (raf.current) return;
    let last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(MAX_FRAME_DT, (now - last) / 1000);
      last = now;
      let busy = false;
      for (const s of pods.current.values()) {
        s.b = s.b.map((v, i) => springStep(v, s.to[i]!, BOX_SPRING, dt)) as PodState["b"];
        const cx = s.b[0].x + s.b[2].x / 2;
        const cy = s.b[1].x + s.b[3].x / 2;
        s.lag = [springStep(s.lag[0], cx, LAG_SPRING, dt), springStep(s.lag[1], cy, LAG_SPRING, dt)];
        const ot = s.on ? 1 : 0;
        s.o = springStep(s.o, ot, FADE_SPRING, dt);
        if (s.b.some((v, i) => !springSettled(v, s.to[i]!, 0.05)) || !springSettled(s.lag[0], cx, 0.05) || !springSettled(s.lag[1], cy, 0.05) || !springSettled(s.o, ot)) busy = true;
      }
      write();
      raf.current = busy ? requestAnimationFrame(frame) : 0;
    };
    raf.current = requestAnimationFrame(frame);
  }, [write]);

  useLayoutEffect(() => {
    if (k === 0) return;
    const snapAll = reduced || lastWide.current !== wide;
    lastWide.current = wide;
    for (const key of POD_KEYS) {
      const to = boxes.get(key) ?? null;
      const s = pods.current.get(key);
      if (!s) {
        const b = to ?? ([0, 0, 0, 0] as Box);
        pods.current.set(key, { b: springs4(b), lag: centre(b), o: sp(to ? 1 : 0), to: b, on: !!to });
        continue;
      }
      if (to) {
        // A pod coming back onto the page grows in its new slot rather than flying in from where it left.
        if (!s.on && s.o.x < 0.05) {
          s.b = springs4(to);
          s.lag = centre(to);
        }
        s.to = to;
        s.on = true;
      } else s.on = false;
      if (snapAll) {
        s.b = springs4(s.to);
        s.lag = centre(s.to);
        s.o = sp(s.on ? 1 : 0);
      }
    }
    write();
    if (!snapAll) tick();
  }, [boxes, k, wide, reduced, write, tick]);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const openOrb = useCallback(() => setOrbOpen(true), []);
  const closeOrb = useCallback(() => {
    setOrbOpen(false);
    window.setTimeout(() => goLiveRef.current?.focus(), 0);
  }, []);

  const base = roleColor(scheme, "base");
  return (
    <div ref={ref} className="gid">
      <div className="gid-cast" role="group" aria-label="Demo profiles">
        <span className="gid-cast__label">Demo people</span>
        {ID_CAST.map((p, i) => (
          <button
            key={p.id}
            type="button"
            className={`gid-cast__chip${i === pi ? " is-on" : ""}`}
            aria-pressed={i === pi}
            onClick={() => {
              if (i !== pi) switchTo(i);
            }}
          >
            {p.kind}
          </button>
        ))}
        {reduced ? null : (
          <button type="button" className="gid-cast__play" onClick={() => setPlaying((v) => !v)} aria-label={playing ? "Pause the demo" : "Play the demo"}>
            {playing ? <Icon d="M9 6v12M15 6v12" size={14} stroke={2.4} /> : <Icon d="M8 5.5v13l10.5-6.5z" size={14} />}
          </button>
        )}
      </div>
      <div className="gh-idprof" style={{ height: box.h * k }}>
        {k > 0 ? (
          <div
            ref={stageRef}
            className={`gds gds--live${seen ? " is-in" : ""}${swapping ? " is-swapping" : ""}`}
            style={{ width: box.w, height: box.h, transform: `translateX(-50%) scale(${k})` }}
          >
            <div className="gds-art" style={{ left: -box.x, width: 390, height: box.h }}>
              <svg ref={svgRef} className="gds-goo" width={box.w} height={box.h} viewBox={`${box.x} 0 ${box.w} ${box.h}`} style={{ left: box.x, width: box.w }} aria-hidden>
                <defs>
                  <GooFilter id={`gip-${uid}`} x={box.x - 40} y={-40} width={box.w + 80} height={box.h + 80} spec={splexSpec(scheme)} params={GOO_ENV_PARAMS} />
                </defs>
                <g filter={`url(#gip-${uid})`}>
                  <rect x={px} y={py} width={pw} height={ph} rx={pr} fill={base} />
                  {POD_KEYS.map((key) => (
                    <rect key={key} data-goo={key} width={0} height={0} fill={base} />
                  ))}
                  {POD_KEYS.map((key) => (
                    <circle key={key} data-drip={key} r={0} fill={base} />
                  ))}
                </g>
              </svg>
              <ProfilePodsGrid wide={wide} Item={LiveItem} person={person} boxes={boxes} scheme={scheme} onGoLive={openOrb} goLiveRef={goLiveRef} />
            </div>
          </div>
        ) : null}
      </div>
      {orbOpen && host ? (
        <Suspense fallback={null}>
          <IdOrbDemo scheme={scheme} person={person} host={host} onClose={closeOrb} />
        </Suspense>
      ) : null}
    </div>
  );
}
