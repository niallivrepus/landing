import { createSquirclePath } from "@jokuh/gooey";
import { BookOpen, Briefcase, ChevronRight, Crown, DoorOpen, ImagePlus, Lock, MessageCircle, Mic, Plus, Sparkles, Ticket, Users, type LucideIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from "react";
import { JokuhOO } from "../../../brand/JokuhOO";
import { SquircleBox } from "../../../system";
import { GooFilter } from "../GooFilter";
import { babyOOLook } from "../GooHeroSwarm";
import { gooParams, prefersReducedMotion, splexSpec, GOO_ENV_PARAMS, type GooScheme } from "../goo-kit";
import { useGooLoop } from "../use-goo-loop";
import { TownSky } from "./TownSky";
import { dayLook } from "./town-clock";
import {
  AGENT_JOBS,
  OWNER_BRIEF,
  BUILD_ORDER,
  PEOPLE,
  STARTER_TOWN,
  TALL,
  TOWN_BUILDINGS,
  WIDE,
  JOURNEY_BUILDINGS,
  JOURNEY_TALL,
  JOURNEY_TOWN,
  JOURNEY_WIDE,
  doorOf,
  grassFor,
  pathLength,
  personById,
  placesFor,
  pointAt,
  route,
  type Pt,
  type SceneLine,
  type TownBuildingKind,
  type TownLayout,
  type TownPerson,
  type TownView,
} from "./town-model";
import "./goo-town.css";

const ICONS: Record<TownBuildingKind, LucideIcon> = {
  gate: DoorOpen,
  plaza: MessageCircle,
  stage: Mic,
  market: Ticket,
  townHall: Sparkles,
  team: Users,
  library: BookOpen,
  agents: Briefcase,
};

const AGENT_LOOKS = ["solar", "aether", "flame"] as const;
const WALK_SPEED = 40;
const AGENT_SPEED = 56;
const DAY_SECONDS = 180;
/** Buildings keep their shape: a tighter goo than the ground. */
const BUILDING_GOO = gooParams(26, 64);

type Mover = { path: Pt[]; len: number; dist: number; wait: number; at: TownBuildingKind; job: number };

/** A squircle (Figma 100% smoothing, the app's shape) as an SVG path placed at (x, y). */
function Sq({ x, y, w, h, r, fill, className }: { x: number; y: number; w: number; h: number; r: number; fill?: string; className?: string }) {
  const d = useMemo(() => createSquirclePath({ width: w, height: h, cornerRadius: r, cornerSmoothing: 1 }), [w, h, r]);
  return <path d={d} transform={`translate(${x} ${y})`} fill={fill} className={className} />;
}

/** One goo building, in stage units around its lot. Bodies are squircles; roofs, spires and awnings merge in the goo. */
function BuildingShape({ kind, x, y, s, fill }: { kind: TownBuildingKind; x: number; y: number; s: number; fill: string }) {
  const r = (n: number) => n * s;
  const body = (w: number, h: number, top: number) => <Sq x={x - r(w / 2)} y={y - r(top)} w={r(w)} h={r(h)} r={r(22)} fill={fill} />;
  switch (kind) {
    case "gate":
      return (
        <g>
          <Sq x={x - r(40)} y={y - r(40)} w={r(20)} h={r(70)} r={r(9)} fill={fill} />
          <Sq x={x + r(20)} y={y - r(40)} w={r(20)} h={r(70)} r={r(9)} fill={fill} />
          <Sq x={x - r(44)} y={y - r(52)} w={r(88)} h={r(20)} r={r(10)} fill={fill} />
          <circle cx={x} cy={y - r(60)} r={r(10)} fill={fill} />
        </g>
      );
    case "townHall":
      return (
        <g>
          <Sq x={x - r(52)} y={y - r(96)} w={r(104)} h={r(96)} r={r(30)} fill={fill} />
          <rect x={x - r(16)} y={y - r(8)} width={r(32)} height={r(26)} rx={r(10)} fill={fill} />
          <Sq x={x - r(58)} y={y + r(12)} w={r(116)} h={r(38)} r={r(19)} fill="#2c81ff" />
        </g>
      );
    case "plaza":
      return (
        <g>
          {body(76, 58, 28)}
          <circle cx={x - r(14)} cy={y - r(36)} r={r(12)} fill={fill} />
          <circle cx={x + r(12)} cy={y - r(42)} r={r(15)} fill={fill} />
        </g>
      );
    case "stage":
      return (
        <g>
          {body(84, 52, 22)}
          <ellipse cx={x} cy={y - r(26)} rx={r(46)} ry={r(16)} fill={fill} />
          <rect x={x + r(22)} y={y - r(62)} width={r(7)} height={r(34)} rx={r(3.5)} fill={fill} />
          <circle cx={x + r(25.5)} cy={y - r(64)} r={r(8)} fill={fill} />
        </g>
      );
    case "market":
      return (
        <g>
          {body(74, 54, 26)}
          {[-27, -9, 9, 27].map((dx) => (
            <circle key={dx} cx={x + r(dx)} cy={y - r(30)} r={r(11)} fill={fill} />
          ))}
        </g>
      );
    case "team":
      return (
        <g>
          {body(76, 58, 28)}
          <Sq x={x - r(26)} y={y - r(56)} w={r(52)} h={r(34)} r={r(14)} fill={fill} />
        </g>
      );
    case "library":
      return (
        <g>
          <Sq x={x - r(42)} y={y - r(4)} w={r(84)} h={r(34)} r={r(14)} fill={fill} />
          <Sq x={x - r(33)} y={y - r(30)} w={r(66)} h={r(32)} r={r(13)} fill={fill} />
          <Sq x={x - r(23)} y={y - r(53)} w={r(46)} h={r(28)} r={r(12)} fill={fill} />
        </g>
      );
    case "agents":
      return (
        <g>
          {body(84, 56, 26)}
          <Sq x={x - r(30)} y={y - r(56)} w={r(16)} h={r(32)} r={r(7)} fill={fill} />
          <circle cx={x - r(22)} cy={y - r(62)} r={r(6)} fill={fill} />
        </g>
      );
  }
}

/** Crisp details on top of the goo: a door and two lit windows. */
function BuildingFace({ kind, x, y, s }: { kind: TownBuildingKind; x: number; y: number; s: number }) {
  const r = (n: number) => n * s;
  if (kind === "townHall") return null;
  if (kind === "gate") return <Sq x={x - r(20)} y={y - r(32)} w={r(40)} h={r(62)} r={r(14)} className="gt-door gt-door--open" />;
  return (
    <g>
      <Sq x={x - r(9)} y={y + r(6)} w={r(18)} h={r(24)} r={r(7)} className="gt-door" />
      {kind !== "library" ? (
        <>
          {[-22, -7, 8].map((dx) => (
            <Sq key={dx} x={x + r(dx)} y={y - r(10)} w={r(14)} h={r(9)} r={r(3)} className="gt-window" />
          ))}
        </>
      ) : null}
    </g>
  );
}

function Who({ who, size = 24 }: { who: SceneLine["who"]; size?: number }) {
  if (!who) return null;
  if (who === "oo") return <JokuhOO size={size} />;
  if (who === "baby") return <JokuhOO size={size} look={babyOOLook("solar")} />;
  const p = personById(who);
  return <img className="gt-face gt-face--sm" src={p.face} alt="" width={size * 0.8} height={size} />;
}

/**
 * `journey`: the homepage "where" section. Only Chat, Town Hall and Calls, no building, no view switch, owner brief,
 * logo upload, side cards or person cards; scenes and labels from `JOURNEY_BUILDINGS` (claims the brief allows).
 * Without it: the full `/concepts/town` draft.
 */
export default function GooTownLive({ scheme, journey = false }: { scheme: GooScheme; journey?: boolean }) {
  const uid = useId().replace(/[:]/g, "");
  const frameEl = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<TownLayout>(journey ? JOURNEY_WIDE : WIDE);
  const [k, setK] = useState(1);
  const [built, setBuilt] = useState<TownBuildingKind[]>(journey ? [...JOURNEY_TOWN] : [...STARTER_TOWN]);
  const [fresh, setFresh] = useState<TownBuildingKind | null>(null);
  const [selected, setSelected] = useState<TownBuildingKind>("townHall");
  const [person, setPerson] = useState<TownPerson | null>(null);
  const [view, setView] = useState<TownView>("team");
  const [touched, setTouched] = useState(false);
  const [townName, setTownName] = useState("Your town");
  const [reduced] = useState(prefersReducedMotion);
  const [logo, setLogo] = useState<string | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const rootEl = useRef<HTMLDivElement>(null);
  const sunEl = useRef<HTMLButtonElement>(null);
  const moonEl = useRef<HTMLButtonElement>(null);
  const phaseEl = useRef<HTMLSpanElement>(null);
  /** The town clock: 0 = midnight, 0.5 = noon. Starts at the visitor's own time of day. */
  const clockRef = useRef<number>((() => {
    const d = new Date();
    return (d.getHours() + d.getMinutes() / 60) / 24;
  })());
  const clockTarget = useRef<number | null>(null);
  const lastApplied = useRef(-1);
  const jumpTo = (to: "day" | "night") => {
    setTouched(true);
    const t = clockRef.current;
    const goal = to === "day" ? 0.5 : 0.94;
    clockTarget.current = t < goal ? goal : goal + 1;
    if (reduced) {
      clockRef.current = goal;
      clockTarget.current = null;
      applyClock(goal, true);
    } else wake();
  };
  const applyClock = (t: number, force = false) => {
    if (!force && Math.abs(t - lastApplied.current) < 0.0015) return;
    lastApplied.current = t;
    const root = rootEl.current;
    if (!root) return;
    const l = layoutRef.current;
    const v = dayLook(t);
    root.style.setProperty("--gt-sky-top", v.skyTop);
    root.style.setProperty("--gt-sky-mid", v.skyMid);
    root.style.setProperty("--gt-sky-low", v.skyLow);
    root.style.setProperty("--gt-tint", v.tint);
    root.style.setProperty("--gt-night", v.night.toFixed(3));
    root.style.setProperty("--gt-sky-ink", v.night > 0.45 ? "#ffffff" : "#111111");
    const wide = l.w > l.h;
    const horizon = wide ? 250 : 175;
    const arc = wide ? 200 : 130;
    const place = (el: HTMLElement | null, u: number, up: boolean) => {
      if (!el) return;
      const x = l.w * (0.06 + 0.88 * u);
      const y = horizon - arc * Math.sin(Math.PI * u);
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      const vis = up ? Math.min(1, Math.sin(Math.PI * u) * 4) : 0;
      el.style.opacity = vis.toFixed(2);
      el.style.pointerEvents = vis > 0.3 ? "auto" : "none";
    };
    const sunU = (t - 0.25) / 0.5;
    place(sunEl.current, Math.min(1, Math.max(0, sunU)), sunU > 0 && sunU < 1);
    const mt = (t + 0.5) % 1;
    const moonU = (mt - 0.25) / 0.5;
    place(moonEl.current, Math.min(1, Math.max(0, moonU)), moonU > 0 && moonU < 1);
    if (phaseEl.current) {
      const h = t * 24;
      const word = h < 5 ? "Night" : h < 11 ? "Morning" : h < 17 ? "Afternoon" : h < 21 ? "Evening" : "Night";
      const text = `${word} in your town`;
      if (phaseEl.current.textContent !== text) phaseEl.current.textContent = text;
    }
  };

  const builtRef = useRef(built);
  builtRef.current = built;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const walkerEls = useRef<(HTMLButtonElement | null)[]>([]);
  const agentEls = useRef<(HTMLDivElement | null)[]>([]);
  const popEls = useRef<(HTMLSpanElement | null)[]>([]);
  const walkers = useRef<Mover[]>([]);
  const agents = useRef<Mover[]>([]);
  const popUntil = useRef<number[]>([-1, -1, -1]);

  useEffect(() => {
    const el = frameEl.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[entries.length - 1]?.contentRect.width ?? WIDE.w;
      const next = w < 640 ? (journey ? JOURNEY_TALL : TALL) : journey ? JOURNEY_WIDE : WIDE;
      setLayout(next);
      setK(w / next.w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    walkers.current = PEOPLE.map((p, i) => {
      const places = placesFor(p, builtRef.current);
      const from = places[i % places.length]!;
      const to = places[(i + 1) % places.length]!;
      const path = route(layout, doorOf(layout, from), doorOf(layout, to));
      const len = pathLength(path);
      return { path, len, dist: ((i * 0.37) % 1) * len, wait: 0, at: to, job: 0 };
    });
    agents.current = AGENT_LOOKS.map((_, i) => {
      const home = doorOf(layout, "agents");
      return { path: [home, home], len: 0, dist: 0, wait: 0.4 + i * 1.5, at: "agents", job: i };
    });
  }, [layout]);

  const paint = (dt: number, t: number) => {
    const l = layoutRef.current;
    const ws = walkers.current;
    for (let i = 0; i < ws.length; i++) {
      const m = ws[i]!;
      if (m.wait > 0) m.wait -= dt;
      else if (m.dist >= m.len) {
        m.wait = 1.4 + ((i * 7919 + Math.floor(t)) % 9) * 0.4;
        const places = placesFor(PEOPLE[i]!, builtRef.current).filter((b) => b !== m.at);
        const to = places[Math.floor((((i * 0.618 + t * 0.37) % 1) + 1) % 1 * places.length)] ?? "townHall";
        const end = doorOf(l, to);
        const jitter = ((i % 5) - 2) * 9 * l.scale;
        m.path = route(l, m.path[m.path.length - 1]!, { x: end.x + jitter, y: end.y + Math.abs(jitter) * 0.4 });
        m.len = pathLength(m.path);
        m.dist = 0;
        m.at = to;
      } else m.dist += WALK_SPEED * l.scale * dt;
      const p = pointAt(m.path, Math.min(m.dist, m.len));
      const walking = m.wait <= 0 && m.dist < m.len;
      const bob = walking ? Math.abs(Math.sin(t * 8 + i)) * -3 : 0;
      const el = walkerEls.current[i];
      if (el) el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y + bob).toFixed(1)}px, 0)`;
    }
    const hasWorkshop = builtRef.current.includes("agents");
    const as = agents.current;
    for (let i = 0; i < as.length; i++) {
      const a = as[i]!;
      const el = agentEls.current[i];
      if (!el) continue;
      const vis = hasWorkshop ? "1" : "0";
      if (el.style.opacity !== vis) el.style.opacity = vis;
      if (!hasWorkshop) continue;
      if (a.wait > 0) a.wait -= dt;
      else if (a.dist >= a.len) {
        const home = doorOf(l, "agents");
        const atHome = a.at === "agents";
        if (atHome) {
          a.job = (a.job + 1) % AGENT_JOBS.length;
          const job = AGENT_JOBS[a.job]!;
          const to = builtRef.current.includes(job.to) ? job.to : "townHall";
          const d = doorOf(l, to);
          a.path = route(l, home, { x: d.x + (i - 1) * 16 * l.scale, y: d.y });
          a.at = to;
        } else {
          const pop = popEls.current[i];
          if (pop) pop.textContent = AGENT_JOBS[a.job]!.done;
          popUntil.current[i] = t + 2.4;
          a.path = route(l, a.path[a.path.length - 1]!, { x: home.x + (i - 1) * 18 * l.scale, y: home.y });
          a.at = "agents";
        }
        a.len = pathLength(a.path);
        a.dist = 0;
        a.wait = atHome ? 0.3 : 1.6;
      } else a.dist += AGENT_SPEED * l.scale * dt;
      const p = pointAt(a.path, Math.min(a.dist, a.len));
      const moving = a.wait <= 0 && a.dist < a.len;
      const hop = moving ? Math.abs(Math.sin(t * 7 + i * 2)) * -5 : 0;
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y + hop).toFixed(1)}px, 0)`;
      const pop = popEls.current[i];
      const on = t < popUntil.current[i]!;
      if (pop && pop.classList.contains("is-on") !== on) pop.classList.toggle("is-on", on);
    }
  };

  const { wake } = useGooLoop(frameEl, (dt, t) => {
    paint(dt, t);
    // One town day every 3 minutes; tapping the sun or moon fast forwards (about 2 s).
    const goal = clockTarget.current;
    if (goal != null) {
      const next = clockRef.current + dt * 0.25;
      if (next >= goal) {
        clockRef.current = goal % 1;
        clockTarget.current = null;
      } else clockRef.current = next;
      applyClock(clockRef.current % 1);
    } else if (!reduced) {
      clockRef.current = (clockRef.current + dt / DAY_SECONDS) % 1;
      applyClock(clockRef.current);
    }
    return true;
  });
  useEffect(() => {
    applyClock(clockRef.current, true);
    if (reduced) paint(0, 0);
    else wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, layout]);

  // Until the visitor taps, the town shows itself one building at a time.
  useEffect(() => {
    if (touched || view === "owner") return undefined;
    const id = window.setInterval(() => {
      setSelected((s) => {
        const list = builtRef.current;
        return list[(list.indexOf(s) + 1) % list.length]!;
      });
    }, 4600);
    return () => window.clearInterval(id);
  }, [touched, view]);

  useEffect(() => {
    if (!fresh) return undefined;
    const id = window.setTimeout(() => setFresh(null), 900);
    return () => window.clearTimeout(id);
  }, [fresh]);

  const build = (kind: TownBuildingKind) => {
    setTouched(true);
    setPerson(null);
    setBuilt((b) => (b.includes(kind) ? b : [...b, kind]));
    setFresh(kind);
    setSelected(kind);
  };
  const pick = (kind: TownBuildingKind) => {
    setTouched(true);
    setPerson(null);
    setSelected(kind);
  };

  const s = layout.scale;
  /** The world is drawn in daytime colours; the town clock tints it into evening and night. */
  const world = "light" as GooScheme;
  const plaque = world === "dark" ? "#e9edf7" : "#ffffff";
  const logoPath = useMemo(() => createSquirclePath({ width: 84 * layout.scale - 2, height: 76 * layout.scale - 2, cornerRadius: 22 * layout.scale, cornerSmoothing: 1 }), [layout]);
  const grass = useMemo(() => grassFor(layout), [layout]);
  const ground = world === "dark" ? "#3a8a5c" : "#a6e08f";
  const groundLight = world === "dark" ? "#4a9c66" : "#bdeb9f";
  const groundDark = world === "dark" ? "#2f7a50" : "#8fd27a";
  const pathFill = world === "dark" ? "#86c08c" : "#f5ecd3";
  const hedgeFill = world === "dark" ? "#24683f" : "#4cae5c";
  const unbuilt = journey ? [] : BUILD_ORDER.filter((b) => !built.includes(b));
  const spec = TOWN_BUILDINGS[selected];
  const SelIcon = ICONS[selected];
  const material = useMemo(() => ({ ...splexSpec(world), alphaRow: "0 0 0 0 1" }), []);
  const visitor = view === "visitor";
  const owner = view === "owner";
  const locked = (b: TownBuildingKind) => visitor && TOWN_BUILDINGS[b].side === "back";
  const journeySpec = journey ? JOURNEY_BUILDINGS[selected] : undefined;
  const scene = journeySpec ? journeySpec.scene : owner ? null : locked(selected) ? null : visitor && spec.visitorScene ? spec.visitorScene : spec.scene;
  const sceneAt = layout.lots[selected];
  // Bubbles float above their building (kept inside the frame); Town Hall's sits beside it so the logo stays clear.
  const frameW = layout.w * k;
  // Journey: a small bubble on the grass just under its building (never up in the sky with the clouds).
  const sceneStyle = journey
    ? ({
        left: sceneAt.x * k,
        top: (sceneAt.y + (selected === "townHall" ? 128 : 74) * s) * k,
        "--gt-accent": spec.accent,
      } as CSSProperties)
    : ({
    left:
      selected === "townHall"
        ? (sceneAt.x + 66 * s) * k
        : Math.min(Math.max(sceneAt.x * k, 150), frameW - 150),
    top: selected === "townHall" ? (sceneAt.y - 40 * s) * k : (sceneAt.y - 74 * s) * k,
    "--gt-accent": spec.accent,
  } as CSSProperties);
  const frostPath = useMemo(
    () => createSquirclePath({ width: layout.back.w, height: layout.back.h, cornerRadius: 64, cornerSmoothing: 1 }),
    [layout],
  );

  return (
    <div className="gt" data-scheme={scheme} ref={rootEl}>
      <SquircleBox radius={layout.w < layout.h ? 40 : 52} className="gt-frame-box" fillClassName="gt-frame" rimClassName="gt-frame__rim" style={{ height: layout.h * k }}>
        <div ref={frameEl} className={`gt-frame__inner${layout.w < layout.h ? " is-tall" : ""}`}>
          <div className="gt-stage" style={{ width: layout.w, height: layout.h, transform: `scale(${k})`, "--gt-w": `${layout.w}px` } as CSSProperties}>
            <div className="gt-skybg" aria-hidden />
            <TownSky layout={layout} layer="base" />

            <svg className="gt-goo" width={layout.w} height={layout.h} viewBox={`0 0 ${layout.w} ${layout.h}`} aria-hidden>
              <defs>
                <GooFilter id={`gt-g-${uid}`} x={0} y={0} width={layout.w} height={layout.h} spec={material} params={GOO_ENV_PARAMS} />
                <GooFilter id={`gt-b-${uid}`} x={0} y={0} width={layout.w} height={layout.h} spec={material} params={BUILDING_GOO} />
              </defs>
              <g className="gt-island" filter={`url(#gt-g-${uid})`}>
                {layout.island.map(([x, y, rx, ry], i) => (
                  <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill={ground} />
                ))}
                {grass.patches.map((p, i) => (
                  <ellipse key={`gp-${i}`} cx={p.x} cy={p.y} rx={p.rx} ry={p.ry} fill={p.light ? groundLight : groundDark} />
                ))}
                {built
                  .filter((b) => b !== "townHall")
                  .map((b) => {
                    const a = doorOf(layout, "townHall");
                    const z = doorOf(layout, b);
                    return <line key={`p-${b}`} x1={a.x} y1={a.y + 16 * s} x2={z.x} y2={z.y} stroke={pathFill} strokeWidth={13 * s} strokeLinecap="round" />;
                  })}
              </g>
              <g className="gt-grass" aria-hidden>
                {grass.stones.map((p, i) => (
                  <ellipse key={`st-${i}`} cx={p.x} cy={p.y} rx={p.r * 1.4} ry={p.r} className="gt-stone" />
                ))}
                {grass.tufts.map((t, i) => (
                  <path
                    key={`tu-${i}`}
                    d="M-4 0 Q-4.5 -5 -6.5 -8 M-1 0 Q-1 -7 0.5 -11 M2 0 Q2.5 -5 5 -8.5 M4.5 0 Q5.5 -3 8 -5"
                    transform={`translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) scale(${(t.flip ? -t.s : t.s).toFixed(2)} ${t.s.toFixed(2)})`}
                    className={t.tone > 0.66 ? "gt-tuft gt-tuft--light" : t.tone > 0.33 ? "gt-tuft" : "gt-tuft gt-tuft--dark"}
                  />
                ))}
                {grass.flowers.map((f, i) => (
                  <g key={`fl-${i}`} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)})`}>
                    <path d="M0 0 L0 -6" className="gt-tuft gt-tuft--dark" />
                    <circle cx={0} cy={-7} r={2.6 * s} fill={f.c} />
                    <circle cx={0} cy={-7} r={1 * s} fill="#ffcf3a" />
                  </g>
                ))}
              </g>
              <g filter={`url(#gt-b-${uid})`}>
                {layout.hedge.map((p, i) => (
                  <circle key={`h-${i}`} cx={p.x} cy={p.y} r={13 * s} fill={hedgeFill} />
                ))}
                {layout.trees.map((p, i) => (
                  <g key={`t-${i}`} className="gt-tree" style={{ animationDelay: `${-i * 0.9}s`, transformOrigin: `${p.x}px ${p.y + 14 * s}px` }}>
                    <circle cx={p.x} cy={p.y} r={14 * s} fill={hedgeFill} />
                    <circle cx={p.x + 9 * s} cy={p.y - 9 * s} r={10 * s} fill={hedgeFill} />
                  </g>
                ))}
                {built.map((b) => {
                  const p = layout.lots[b];
                  return (
                    <g key={b} className={`gt-bldg${fresh === b ? " is-fresh" : ""}${selected === b && !person ? " is-picked" : ""}`} style={{ transformOrigin: `${p.x}px ${p.y + 30 * s}px` }}>
                      <BuildingShape kind={b} x={p.x} y={p.y} s={s} fill={b === "townHall" ? plaque : TOWN_BUILDINGS[b].accent} />
                    </g>
                  );
                })}
              </g>
              <g>
                {built.map((b) => {
                  const p = layout.lots[b];
                  return (
                    <g key={`f-${b}`} className={`gt-bldg${fresh === b ? " is-fresh" : ""}${selected === b && !person ? " is-picked" : ""}`} style={{ transformOrigin: `${p.x}px ${p.y + 30 * s}px` }}>
                      <BuildingFace kind={b} x={p.x} y={p.y} s={s} />
                    </g>
                  );
                })}
              </g>
              {owner && built.includes("townHall") ? (
                <g className="gt-streams">
                  {built
                    .filter((b) => b !== "townHall")
                    .map((b, i) => {
                      const from = layout.lots[b];
                      const to = { x: layout.lots.townHall.x, y: layout.lots.townHall.y + 31 * s };
                      const mx = (from.x + to.x) / 2;
                      const my = Math.min(from.y, to.y) - 60 * s;
                      const d = `M${from.x} ${from.y - 10 * s} Q${mx} ${my} ${to.x} ${to.y}`;
                      const c = TOWN_BUILDINGS[b].accent;
                      return (
                        <g key={`st-${b}`}>
                          <path d={d} className="gt-stream" stroke={c} style={{ animationDelay: `${-i * 0.4}s` }} />
                          {[0, 1, 2].map((k) => (
                            <circle key={k} r={4.5 * s} fill={c} className="gt-stream__drop">
                              <animateMotion dur="2.4s" begin={`${-(k * 0.8 + i * 0.3)}s`} repeatCount="indefinite" path={d} keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines="0.45 0 0.55 1" />
                            </circle>
                          ))}
                        </g>
                      );
                    })}
                </g>
              ) : null}
            </svg>

            {built.includes("townHall") ? (
              <>
                {journey ? (
                  <span
                    className="gt-logo gt-logo--emblem"
                    style={{ left: layout.lots.townHall.x, top: layout.lots.townHall.y - 48 * s, width: 84 * s, height: 76 * s }}
                    aria-hidden
                  >
                    <span className="gt-emblem" style={{ width: 60 * s, height: 60 * s, fontSize: 28 * s }}>
                      {(townName.trim() || "Your town").slice(0, 1).toUpperCase()}
                    </span>
                  </span>
                ) : (
                <button
                  type="button"
                  className={`gt-logo${logo ? " has-logo" : ""}`}
                  style={{ left: layout.lots.townHall.x, top: layout.lots.townHall.y - 48 * s, width: 84 * s, height: 76 * s }}
                  onClick={() => logoInput.current?.click()}
                  aria-label={logo ? "Change your logo" : "Add your logo"}
                >
                  {logo ? (
                    <img src={logo} alt="" />
                  ) : (
                    <>
                      <svg className="gt-logo__dash" viewBox={`0 0 ${84 * s} ${76 * s}`} aria-hidden>
                        <path d={logoPath} />
                      </svg>
                      <ImagePlus size={Math.round(20 * s)} strokeWidth={2} aria-hidden />
                      <span>Your logo</span>
                    </>
                  )}
                </button>
                )}
                <span className={`gt-askoo${owner ? " is-listening" : ""}`} style={{ left: layout.lots.townHall.x, top: layout.lots.townHall.y + 31 * s, fontSize: 15 * s }} aria-hidden>
                  <JokuhOO size={Math.round(24 * s)} />
                  Ask OO
                </span>
              </>
            ) : null}
            <input
              ref={logoInput}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setLogo((old) => {
                  if (old) URL.revokeObjectURL(old);
                  return URL.createObjectURL(f);
                });
                pick("townHall");
              }}
            />

            {built.map((b) => {
              const p = layout.lots[b];
              const Icon = locked(b) ? Lock : ICONS[b];
              return (
                <button
                  key={`hit-${b}`}
                  type="button"
                  className={`gt-hit${selected === b && !person ? " is-picked" : ""}`}
                  style={{ left: p.x, top: p.y, width: 116 * s, height: 124 * s, "--gt-accent": TOWN_BUILDINGS[b].accent } as CSSProperties}
                  aria-label={`${journey ? JOURNEY_BUILDINGS[b]?.plain ?? "" : TOWN_BUILDINGS[b].plain}: ${journey ? JOURNEY_BUILDINGS[b]?.does ?? "" : TOWN_BUILDINGS[b].does}`}
                  aria-pressed={selected === b && !person}
                  onClick={() => pick(b)}
                >
                  <span className={`gt-hit__word${b === "townHall" ? " is-hidden" : ""}`}>
                    <Icon size={13} strokeWidth={2.4} aria-hidden />
                    {journey ? JOURNEY_BUILDINGS[b]?.plain ?? TOWN_BUILDINGS[b].plain : TOWN_BUILDINGS[b].plain}
                  </span>
                </button>
              );
            })}

            {unbuilt.map((b) => {
              const p = layout.lots[b];
              return (
                <button key={`lot-${b}`} type="button" className="gt-lot" style={{ left: p.x, top: p.y, width: 66 * s, height: 66 * s }} onClick={() => build(b)} aria-label={`Build ${TOWN_BUILDINGS[b].plain} here`}>
                  <Plus size={Math.round(22 * s)} strokeWidth={2.4} aria-hidden />
                </button>
              );
            })}

            {PEOPLE.map((p, i) => (
              <button
                key={p.id}
                type="button"
                className={`gt-person${person?.id === p.id ? " is-picked" : ""}${p.side === "back" ? " is-team" : ""}`}
                ref={(el) => {
                  walkerEls.current[i] = el;
                }}
                onClick={() => {
                  if (journey) return;
                  setTouched(true);
                  setPerson(p);
                }}
                tabIndex={journey ? -1 : undefined}
                aria-hidden={journey || undefined}
                aria-label={`${p.name}. Open their page`}
              >
                <img src={p.face} alt="" width={22} height={28} draggable={false} />
              </button>
            ))}

            {AGENT_LOOKS.map((look, i) => (
              <div
                key={look}
                className="gt-agent"
                ref={(el) => {
                  agentEls.current[i] = el;
                }}
                style={{ opacity: 0 }}
                aria-hidden
              >
                <JokuhOO size={Math.round(28 * s)} look={babyOOLook(look)} />
                <span
                  className="gt-agent__pop"
                  ref={(el) => {
                    popEls.current[i] = el;
                  }}
                />
              </div>
            ))}

            {/* Night falls: a multiply tint over the world, then everything that glows sits above it. */}
            <div className="gt-night" aria-hidden />
            <TownSky layout={layout} layer="glow" />
            <div className="gt-lights" aria-hidden>
              {built
                .filter((b) => b !== "gate" && b !== "townHall" && b !== "library")
                .flatMap((b) =>
                  [-22, -7, 8].map((dx) => (
                    <span
                      key={`${b}${dx}`}
                      style={{ left: layout.lots[b].x + (dx + 7) * s, top: layout.lots[b].y - 5.5 * s, width: 14 * s, height: 9 * s }}
                    />
                  )),
                )}
              <span className="gt-lights__plaque" style={{ left: layout.lots.townHall.x, top: layout.lots.townHall.y - 48 * s, width: 104 * s, height: 96 * s }} />
            </div>
            <button
              type="button"
              ref={sunEl}
              className="gt-orb gt-orb--sun"
              onClick={() => jumpTo("night")}
              aria-label="It's daytime. Tap to skip to night"
            />
            <button
              type="button"
              ref={moonEl}
              className="gt-orb gt-orb--moon"
              onClick={() => jumpTo("day")}
              aria-label="It's night. Tap to skip to morning"
            />

            <div
              className={`gt-frost${visitor ? " is-on" : ""}`}
              style={{ left: layout.back.x, top: layout.back.y, width: layout.back.w, height: layout.back.h, clipPath: `path('${frostPath}')` }}
              aria-hidden={!visitor}
            >
              <span className="gt-frost__tag">
                <Lock size={14} strokeWidth={2.4} aria-hidden /> Just your team
              </span>
            </div>

            <div className="gt-sign" style={{ left: layout.sign.x, top: layout.sign.y }}>
              <span className="gt-sign__name">{townName.trim() || "Your town"}</span>
              <span className="gt-sign__time" ref={phaseEl}>
                Daytime in your town
              </span>
              <span className="gt-sign__sub">
                {PEOPLE.filter((p) => p.side === "back").length} on the team · {PEOPLE.filter((p) => p.side === "front").length} in the community
              </span>
            </div>
          </div>

          {/* Unscaled overlays: the view switch and the live moment stay readable at any size. */}
          {journey ? null : (
          <div className="gt-view" role="radiogroup" aria-label="See your town as">
            {(["team", "visitor", "owner"] as const).map((v) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={view === v}
                className={view === v ? "is-on" : undefined}
                onClick={() => {
                  setView(v);
                  setPerson(null);
                  if (v === "owner") setSelected("townHall");
                }}
              >
                {v === "owner" ? <Crown size={13} strokeWidth={2.4} aria-hidden /> : null}
                {v === "team" ? "Your team" : v === "visitor" ? "A visitor" : "The owner"}
              </button>
            ))}
          </div>
          )}

          {owner ? (
            <SquircleBox key="brief" radius={26} className="gt-brief" fillClassName="gt-brief__fill" rimClassName="gt-brief__rim">
              <div className="gt-brief__head">
                <JokuhOO size={30} />
                <div>
                  <p className="gt-brief__title">Good morning. Here's your town.</p>
                  <p className="gt-brief__sub">
                    <Lock size={11} strokeWidth={2.6} aria-hidden /> Only you, and the people you pick, see this
                  </p>
                </div>
              </div>
              <ul className="gt-brief__list">
                {OWNER_BRIEF.filter((l) => !l.needs || built.includes(l.needs)).map((l, i) => {
                  const who = PEOPLE.find((p) => p.id === l.to);
                  const kind = who ? null : (l.to as TownBuildingKind);
                  const Icon = kind ? ICONS[kind] : null;
                  return (
                    <li key={l.text} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
                      <button
                        type="button"
                        style={{ "--gt-accent": kind ? TOWN_BUILDINGS[kind].accent : "#2c81ff" } as CSSProperties}
                        onClick={() => {
                          setTouched(true);
                          if (who) setPerson(who);
                          else if (kind) {
                            setPerson(null);
                            setSelected(kind);
                          }
                        }}
                      >
                        <span className="gt-brief__icon" aria-hidden>
                          {who ? <img className="gt-face gt-face--sm" src={who.face} alt="" /> : Icon ? <Icon size={14} strokeWidth={2.4} /> : null}
                        </span>
                        <span className="gt-brief__text">{l.text}</span>
                        <ChevronRight size={15} strokeWidth={2.2} aria-hidden className="gt-brief__go" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </SquircleBox>
          ) : null}

          {scene && !person ? (
            <SquircleBox
              key={`${selected}-${view}`}
              radius={22}
              className={`gt-scene${journey ? " is-below" : selected === "townHall" ? " is-beside" : " is-above"}`}
              fillClassName="gt-scene__fill"
              rimClassName="gt-scene__rim"
              style={sceneStyle}
            >
              {scene.lines.map((l, i) => (
                <div key={i} className={`gt-scene__line${l.strong ? " is-strong" : ""}${l.who === "oo" ? " is-oo" : ""}`} style={{ animationDelay: `${i * 0.35}s` }}>
                  <Who who={l.who} />
                  <span>{l.text}</span>
                </div>
              ))}
              {scene.chips ? (
                <div className="gt-scene__chips" style={{ animationDelay: `${scene.lines.length * 0.35}s` }}>
                  {scene.chips.map((c) => (
                    <span key={c} className="gt-scene__chip">
                      {c}
                    </span>
                  ))}
                </div>
              ) : null}
            </SquircleBox>
          ) : null}
        </div>
      </SquircleBox>

      {journey ? null : (
      <div className="gt-panel">
        {person ? (
          <SquircleBox radius={30} className="gt-card-box" fillClassName="gt-card gh-slab" rimClassName="gt-card__rim">
            <div className="gt-card__head">
              <img className="gt-face gt-face--lg" src={person.face} alt="" width={44} height={56} />
              <div>
                <p className="gt-card__name">{person.side === "back" ? "Your team" : "Your community"}</p>
                <h3 className="gt-card__plain">{person.name}</h3>
              </div>
            </div>
            <p className="gt-card__does">Tap anyone in your town and see everything you share with them, in one place.</p>
            <dl className="gt-card__facts">
              <div>
                <dt>You share</dt>
                <dd>{person.shares}</dd>
              </div>
              <div>
                <dt>{person.side === "back" ? "Promised" : "Next"}</dt>
                <dd>{person.promise}</dd>
              </div>
            </dl>
            <p className="gt-card__instead">
              <span>Instead of</span> a name you have to search for in five apps
            </p>
          </SquircleBox>
        ) : owner ? (
          <SquircleBox radius={30} className="gt-card-box" fillClassName="gt-card gh-slab" rimClassName="gt-card__rim" style={{ "--gt-accent": "#2c81ff" } as CSSProperties}>
            <div className="gt-card__head">
              <span className="gt-card__icon" aria-hidden>
                <JokuhOO size={30} />
              </span>
              <div>
                <p className="gt-card__name">
                  <Lock size={12} strokeWidth={2.6} aria-hidden /> Only you, and the people you pick
                </p>
                <h3 className="gt-card__plain">OO keeps you in the loop</h3>
              </div>
            </div>
            <p className="gt-card__does">
              Every room, call, ticket and agent in your town flows into one place. Each morning OO tells you what happened, what
              you decided and what needs you. Tap a line to go there.
            </p>
            <p className="gt-card__instead">
              <span>Fair to everyone</span> your team can always see when OO is in a room or on a call
            </p>
          </SquircleBox>
        ) : (
          <SquircleBox radius={30} className="gt-card-box" fillClassName="gt-card gh-slab" rimClassName="gt-card__rim" style={{ "--gt-accent": spec.accent } as CSSProperties}>
            <div className="gt-card__head">
              <span className="gt-card__icon" aria-hidden>
                {selected === "townHall" ? <JokuhOO size={30} /> : <SelIcon size={20} strokeWidth={2.2} />}
              </span>
              <div>
                <p className="gt-card__name">
                  {spec.side === "back" ? (
                    <>
                      <Lock size={12} strokeWidth={2.6} aria-hidden /> Just your team
                    </>
                  ) : spec.side === "front" ? (
                    "Open to everyone"
                  ) : (
                    "For your team and your community"
                  )}
                  {spec.soon ? <span className="gt-card__soon">Soon</span> : null}
                </p>
                <h3 className="gt-card__plain">{spec.plain}</h3>
              </div>
            </div>
            <p className="gt-card__does">{locked(selected) ? "Visitors only see a hedge here. This part of town is just for your team." : spec.does}</p>
            <p className="gt-card__instead">
              <span>Instead of</span> {spec.instead}
            </p>
          </SquircleBox>
        )}

        <SquircleBox radius={30} className="gt-card-box" fillClassName="gt-build gh-slab" rimClassName="gt-card__rim">
          <label className="gt-build__label" htmlFor={`gt-name-${uid}`}>
            Name your town
          </label>
          <SquircleBox radius={16} className="gt-input-box" fillClassName="gt-input-fill">
            <input
              id={`gt-name-${uid}`}
              className="gt-build__input"
              value={townName}
              maxLength={22}
              onChange={(e) => setTownName(e.target.value)}
              onFocus={(e) => e.currentTarget.select()}
            />
          </SquircleBox>
          <p className="gt-build__label">{unbuilt.length ? "Add a building" : "Your town is built. Tap a building or a face."}</p>
          <div className="gt-build__chips">
            {unbuilt.map((b) => {
              const Icon = ICONS[b];
              return (
                <button key={b} type="button" className="gt-chip" style={{ "--gt-accent": TOWN_BUILDINGS[b].accent } as CSSProperties} onClick={() => build(b)}>
                  <Icon size={15} strokeWidth={2.4} aria-hidden />
                  {TOWN_BUILDINGS[b].plain}
                </button>
              );
            })}
            {!unbuilt.length ? (
              <button
                type="button"
                className="gt-chip"
                onClick={() => {
                  setBuilt([...STARTER_TOWN]);
                  setSelected("townHall");
                }}
              >
                Start over
              </button>
            ) : null}
          </div>
        </SquircleBox>
      </div>
      )}
    </div>
  );
}
