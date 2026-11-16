import { BookOpen, Briefcase, Leaf, MessageCircle, Phone, Plus, ShoppingBag, Sparkles, type LucideIcon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { JokuhOO } from "../../../brand/JokuhOO";
import { GooFilter } from "../GooFilter";
import { babyOOLook } from "../GooHeroSwarm";
import { GOO_ENV_PARAMS, gooParams, prefersReducedMotion, splexSpec, type GooScheme } from "../goo-kit";
import { useGooLoop } from "../use-goo-loop";
import {
  AGENT_JOBS,
  BUILD_ORDER,
  STARTER_TOWN,
  TALL,
  TOWN_BUILDINGS,
  WALKERS,
  WIDE,
  doorOf,
  pathLength,
  pointAt,
  rng,
  route,
  type Pt,
  type TownBuildingKind,
  type TownLayout,
} from "./town-model";
import "./goo-town.css";

const ICONS: Record<TownBuildingKind, LucideIcon> = {
  townHall: Sparkles,
  plaza: MessageCircle,
  stage: Phone,
  library: BookOpen,
  agents: Briefcase,
  market: ShoppingBag,
  park: Leaf,
};

const AGENT_LOOKS = ["solar", "aether", "flame"] as const;
const WALK_SPEED = 44;
const AGENT_SPEED = 58;
/** Buildings keep their shape: a tighter goo than the ground (house knobs 55/50 melt small roofs). */
const BUILDING_GOO = gooParams(28, 62);

type Mover = { path: Pt[]; len: number; dist: number; wait: number; at: TownBuildingKind; job: number };

/** One goo building. Coordinates are in stage units around the lot centre; every part merges in the goo filter. */
function BuildingShape({ kind, x, y, s, fill }: { kind: TownBuildingKind; x: number; y: number; s: number; fill: string }) {
  const r = (n: number) => n * s;
  const body = <rect x={x - r(34)} y={y - r(28)} width={r(68)} height={r(56)} rx={r(16)} fill={fill} />;
  switch (kind) {
    case "townHall":
      return (
        <g>
          <rect x={x - r(44)} y={y - r(26)} width={r(88)} height={r(58)} rx={r(18)} fill={fill} />
          <circle cx={x} cy={y - r(34)} r={r(28)} fill={fill} />
          <rect x={x - r(4)} y={y - r(82)} width={r(8)} height={r(30)} rx={r(4)} fill={fill} />
          <circle cx={x} cy={y - r(84)} r={r(7)} fill={fill} />
        </g>
      );
    case "plaza":
      return (
        <g>
          {body}
          <circle cx={x - r(14)} cy={y - r(34)} r={r(12)} fill={fill} />
          <circle cx={x + r(12)} cy={y - r(40)} r={r(15)} fill={fill} />
        </g>
      );
    case "stage":
      return (
        <g>
          {body}
          <rect x={x + r(10)} y={y - r(62)} width={r(7)} height={r(40)} rx={r(3.5)} fill={fill} />
          <circle cx={x + r(13.5)} cy={y - r(64)} r={r(8)} fill={fill} />
        </g>
      );
    case "library":
      return (
        <g>
          <rect x={x - r(40)} y={y - r(4)} width={r(80)} height={r(32)} rx={r(12)} fill={fill} />
          <rect x={x - r(32)} y={y - r(30)} width={r(64)} height={r(30)} rx={r(12)} fill={fill} />
          <rect x={x - r(22)} y={y - r(52)} width={r(44)} height={r(26)} rx={r(11)} fill={fill} />
        </g>
      );
    case "agents":
      return (
        <g>
          <rect x={x - r(40)} y={y - r(26)} width={r(80)} height={r(54)} rx={r(16)} fill={fill} />
          <rect x={x - r(28)} y={y - r(54)} width={r(14)} height={r(30)} rx={r(6)} fill={fill} />
          <circle cx={x - r(21)} cy={y - r(60)} r={r(6)} fill={fill} />
        </g>
      );
    case "market":
      return (
        <g>
          {body}
          {[-27, -9, 9, 27].map((dx) => (
            <circle key={dx} cx={x + r(dx)} cy={y - r(30)} r={r(11)} fill={fill} />
          ))}
        </g>
      );
    case "park":
      return (
        <g>
          <circle cx={x - r(22)} cy={y - r(6)} r={r(22)} fill={fill} />
          <circle cx={x + r(18)} cy={y - r(16)} r={r(26)} fill={fill} />
          <circle cx={x + r(4)} cy={y + r(16)} r={r(18)} fill={fill} />
        </g>
      );
  }
}

/** A small bird: two wings that flap (CSS), flown across the sky by CSS. */
function Bird({ i, top }: { i: number; top: number }) {
  return (
    <span className="gt-bird" style={{ top: `${top}%`, animationDelay: `${-i * 4.3}s`, animationDuration: `${17 + (i % 3) * 4}s` }} aria-hidden>
      <span className="gt-bird__bob" style={{ animationDelay: `${-i * 0.7}s` }}>
        <svg width={22} height={12} viewBox="0 0 22 12" className="gt-bird__wings" style={{ animationDelay: `${-i * 0.13}s` }}>
          <path d="M1 4 Q6 -1 11 7 Q16 -1 21 4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </span>
  );
}

export default function GooTownLive({ scheme }: { scheme: GooScheme }) {
  const uid = useId().replace(/[:]/g, "");
  const frameEl = useRef<HTMLDivElement>(null);
  const [layout, setLayout] = useState<TownLayout>(WIDE);
  const [k, setK] = useState(1);
  const [built, setBuilt] = useState<TownBuildingKind[]>([...STARTER_TOWN]);
  const [fresh, setFresh] = useState<TownBuildingKind | null>(null);
  const [selected, setSelected] = useState<TownBuildingKind>("townHall");
  const [touched, setTouched] = useState(false);
  const [townName, setTownName] = useState("Your town");
  const [reduced] = useState(prefersReducedMotion);

  const builtRef = useRef(built);
  builtRef.current = built;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const walkerEls = useRef<(HTMLDivElement | null)[]>([]);
  const agentEls = useRef<(HTMLDivElement | null)[]>([]);
  const popEls = useRef<(HTMLSpanElement | null)[]>([]);
  const walkers = useRef<Mover[]>([]);
  const agents = useRef<Mover[]>([]);
  const popUntil = useRef<number[]>([-1, -1, -1]);

  // Fit: phone layout under 640 px, wide above. ResizeObserver only, never read in the loop.
  useEffect(() => {
    const el = frameEl.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => {
      const w = entries[entries.length - 1]?.contentRect.width ?? WIDE.w;
      const next = w < 640 ? TALL : WIDE;
      setLayout(next);
      setK(w / next.w);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // (Re)seed people whenever the layout changes: each starts at a door, mid stroll.
  useEffect(() => {
    const rand = rng(7);
    walkers.current = WALKERS.map((_, i) => {
      const from = STARTER_TOWN[i % STARTER_TOWN.length]!;
      const to = STARTER_TOWN[(i + 1 + Math.floor(rand() * 3)) % STARTER_TOWN.length]!;
      const path = route(layout, doorOf(layout, from), doorOf(layout, to));
      const len = pathLength(path);
      return { path, len, dist: rand() * len, wait: 0, at: to, job: 0 };
    });
    agents.current = AGENT_LOOKS.map((_, i) => {
      const home = doorOf(layout, "agents");
      return { path: [home, home], len: 0, dist: 0, wait: 0.6 + i * 1.4, at: "agents", job: i };
    });
  }, [layout]);

  const nextWalk = (m: Mover, rand: number) => {
    const l = layoutRef.current;
    const options = builtRef.current.filter((b) => b !== m.at && b !== "agents");
    const to = options[Math.floor(rand * options.length)] ?? "townHall";
    const jitter = (rand - 0.5) * 30 * l.scale;
    const end = doorOf(l, to);
    m.path = route(l, m.path[m.path.length - 1]!, { x: end.x + jitter, y: end.y + Math.abs(jitter) * 0.3 });
    m.len = pathLength(m.path);
    m.dist = 0;
    m.at = to;
  };

  const paint = (dt: number, t: number) => {
    const l = layoutRef.current;
    const ws = walkers.current;
    for (let i = 0; i < ws.length; i++) {
      const m = ws[i]!;
      if (m.wait > 0) m.wait -= dt;
      else if (m.dist >= m.len) {
        m.wait = 1.2 + ((i * 7919 + Math.floor(t)) % 9) * 0.35;
        nextWalk(m, ((i * 0.618 + t * 0.37) % 1 + 1) % 1);
      } else m.dist += WALK_SPEED * l.scale * dt;
      const p = pointAt(m.path, Math.min(m.dist, m.len));
      const walking = m.wait <= 0 && m.dist < m.len;
      const bob = walking ? Math.abs(Math.sin(t * 9 + i)) * -3 : 0;
      const el = walkerEls.current[i];
      if (el) el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${(p.y + bob).toFixed(1)}px, 0)`;
    }
    const hasWorkshop = builtRef.current.includes("agents");
    const as = agents.current;
    for (let i = 0; i < as.length; i++) {
      const a = as[i]!;
      const el = agentEls.current[i];
      if (!el) continue;
      if (!hasWorkshop) {
        el.style.opacity = "0";
        continue;
      }
      el.style.opacity = "1";
      if (a.wait > 0) a.wait -= dt;
      else if (a.dist >= a.len) {
        const home = doorOf(l, "agents");
        const atHome = a.at === "agents";
        if (atHome) {
          a.job = (a.job + 1) % AGENT_JOBS.length;
          const job = AGENT_JOBS[a.job]!;
          const to = builtRef.current.includes(job.to) ? job.to : "townHall";
          a.path = route(l, home, { ...doorOf(l, to), x: doorOf(l, to).x + (i - 1) * 16 * l.scale });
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
    return true;
  });

  useEffect(() => {
    if (reduced) paint(0, 0);
    else wake();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, layout]);

  // Until the visitor taps, the card walks the town by itself.
  useEffect(() => {
    if (touched) return undefined;
    const id = window.setInterval(() => {
      setSelected((s) => {
        const list = builtRef.current;
        return list[(list.indexOf(s) + 1) % list.length]!;
      });
    }, 4200);
    return () => window.clearInterval(id);
  }, [touched]);

  useEffect(() => {
    if (!fresh) return undefined;
    const id = window.setTimeout(() => setFresh(null), 900);
    return () => window.clearTimeout(id);
  }, [fresh]);

  const build = (kind: TownBuildingKind) => {
    setTouched(true);
    setBuilt((b) => (b.includes(kind) ? b : [...b, kind]));
    setFresh(kind);
    setSelected(kind);
  };
  const pick = (kind: TownBuildingKind) => {
    setTouched(true);
    setSelected(kind);
  };

  const s = layout.scale;
  const ground = scheme === "dark" ? "#3d8f5a" : "#9fdc8a";
  const pathFill = scheme === "dark" ? "#8cc48a" : "#f3ead2";
  const treeFill = scheme === "dark" ? "#2f7a46" : "#4fb85f";
  const unbuilt = BUILD_ORDER.filter((b) => !built.includes(b));
  const spec = TOWN_BUILDINGS[selected];
  const SelIcon = ICONS[selected];
  // Same Splex highlights and rim, but opaque so the town keeps its colours in dark mode too.
  const material = useMemo(() => ({ ...splexSpec(scheme), alphaRow: "0 0 0 0 1" }), [scheme]);

  return (
    <div className="gt" data-scheme={scheme}>
      <div className="gt-frame" ref={frameEl} style={{ height: layout.h * k }}>
        <div className="gt-stage" style={{ width: layout.w, height: layout.h, transform: `scale(${k})` }}>
          <div className="gt-sky" style={{ height: layout.horizon + 80 }} aria-hidden>
            <span className="gt-sun" />
            <span className="gt-cloud gt-cloud--a" />
            <span className="gt-cloud gt-cloud--b" />
            <span className="gt-cloud gt-cloud--c" />
            {[0, 1, 2, 3, 4].map((i) => (
              <Bird key={i} i={i} top={10 + ((i * 37) % 45)} />
            ))}
          </div>

          <svg className="gt-goo" width={layout.w} height={layout.h} viewBox={`0 0 ${layout.w} ${layout.h}`} aria-hidden>
            <defs>
              <GooFilter id={`gt-g-${uid}`} x={0} y={0} width={layout.w} height={layout.h} spec={material} params={GOO_ENV_PARAMS} />
              <GooFilter id={`gt-b-${uid}`} x={0} y={0} width={layout.w} height={layout.h} spec={material} params={BUILDING_GOO} />
            </defs>
            <g filter={`url(#gt-g-${uid})`}>
              {layout.island.map(([x, y, r], i) => (
                <ellipse key={i} cx={x} cy={y} rx={r} ry={r * 0.62} fill={ground} />
              ))}
              {built
                .filter((b) => b !== "townHall")
                .map((b) => {
                  const a = doorOf(layout, "townHall");
                  const z = doorOf(layout, b);
                  return <line key={`p-${b}`} x1={a.x} y1={a.y} x2={z.x} y2={z.y} stroke={pathFill} strokeWidth={14 * s} strokeLinecap="round" />;
                })}
            </g>
            <g filter={`url(#gt-b-${uid})`}>
              {layout.trees.map((p, i) => (
                <g key={`t-${i}`} className="gt-tree" style={{ animationDelay: `${-i * 0.9}s` }}>
                  <circle cx={p.x} cy={p.y} r={14 * s} fill={treeFill} />
                  <circle cx={p.x + 9 * s} cy={p.y - 8 * s} r={10 * s} fill={treeFill} />
                </g>
              ))}
              {built.map((b) => {
                const p = layout.lots[b];
                return (
                  <g key={b} className={`gt-bldg${fresh === b ? " is-fresh" : ""}${selected === b ? " is-picked" : ""}`}>
                    <BuildingShape kind={b} x={p.x} y={p.y} s={s} fill={TOWN_BUILDINGS[b].accent} />
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Call room: the people on the call stand outside it, like the app. */}
          {built.includes("stage") ? (
            <div className="gt-oncall" style={{ left: layout.lots.stage.x, top: layout.lots.stage.y + 58 * s }} aria-hidden>
              <span className="gt-oncall__ring" />
              {["#ff6b6b", "#2c81ff", "#21c46b", "#ffb800"].map((c, i) => (
                <span key={c} className="gt-person gt-person--still" style={{ background: c, left: (i - 1.5) * 20 * s, animationDelay: `${i * 0.2}s` }}>
                  {"MKAL"[i]}
                </span>
              ))}
            </div>
          ) : null}

          {/* Chat: little messages rise from the square. */}
          {built.includes("plaza") ? (
            <div className="gt-chat" style={{ left: layout.lots.plaza.x, top: layout.lots.plaza.y - 56 * s }} aria-hidden>
              {[0, 1, 2].map((i) => (
                <span key={i} className="gt-chat__msg" style={{ animationDelay: `${i * 1.3}s`, left: (i - 1) * 18 }} />
              ))}
            </div>
          ) : null}

          {/* Town Hall: the real OO lives here. */}
          <div className="gt-hall-oo" style={{ left: layout.lots.townHall.x, top: layout.lots.townHall.y + 2 * s }}>
            <JokuhOO size={Math.round(40 * s)} label="OO at Town Hall" />
          </div>

          {built.map((b) => {
            const p = layout.lots[b];
            const Icon = ICONS[b];
            return (
              <button
                key={`hit-${b}`}
                type="button"
                className={`gt-hit${selected === b ? " is-picked" : ""}`}
                style={{ left: p.x, top: p.y, width: 110 * s, height: 120 * s }}
                aria-label={`${TOWN_BUILDINGS[b].plain}: ${TOWN_BUILDINGS[b].does}`}
                aria-pressed={selected === b}
                onClick={() => pick(b)}
              >
                {b !== "townHall" && b !== "park" ? (
                  <span className="gt-hit__icon" aria-hidden>
                    <Icon size={Math.round(20 * s)} strokeWidth={2.2} />
                  </span>
                ) : null}
                <span className="gt-hit__word">{TOWN_BUILDINGS[b].plain}</span>
              </button>
            );
          })}

          {unbuilt.map((b) => {
            const p = layout.lots[b];
            return (
              <button
                key={`lot-${b}`}
                type="button"
                className="gt-lot"
                style={{ left: p.x, top: p.y, width: 64 * s, height: 64 * s }}
                onClick={() => build(b)}
                aria-label={`Build ${TOWN_BUILDINGS[b].plain} here`}
              >
                <Plus size={Math.round(22 * s)} strokeWidth={2.4} aria-hidden />
              </button>
            );
          })}

          {WALKERS.map((w, i) => (
            <div
              key={w.name}
              className="gt-person"
              ref={(el) => {
                walkerEls.current[i] = el;
              }}
              style={{ background: w.color }}
              aria-hidden
            >
              {w.name[0]}
            </div>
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

          <div className="gt-sign" style={{ left: layout.lots.townHall.x, top: layout.horizon - 40 }}>
            <span className="gt-sign__name">{townName.trim() || "Your town"}</span>
            <span className="gt-sign__sub">{built.length} buildings · {WALKERS.length} people</span>
          </div>
        </div>
      </div>

      <div className="gt-panel">
        <article className="gt-card gh-slab" style={{ "--gt-accent": spec.accent } as React.CSSProperties} aria-live="polite">
          <div className="gt-card__head">
            <span className="gt-card__icon" aria-hidden>
              {selected === "townHall" ? <JokuhOO size={30} /> : <SelIcon size={18} strokeWidth={2.2} />}
            </span>
            <div>
              <p className="gt-card__name">
                {spec.name}
                {spec.soon ? <span className="gt-card__soon">Soon</span> : null}
              </p>
              <h3 className="gt-card__plain">{spec.plain}</h3>
            </div>
          </div>
          <p className="gt-card__does">{spec.does}</p>
          <p className="gt-card__swap">
            <span className="gt-card__was">In your team chat today</span>
            <span className="gt-card__was-what">{spec.replaces}</span>
          </p>
          <p className="gt-card__moment">{spec.moment}</p>
        </article>

        <div className="gt-build gh-slab">
          <label className="gt-build__label" htmlFor={`gt-name-${uid}`}>
            Name your town
          </label>
          <input
            id={`gt-name-${uid}`}
            className="gt-build__input"
            value={townName}
            maxLength={24}
            onChange={(e) => setTownName(e.target.value)}
            onFocus={(e) => e.currentTarget.select()}
          />
          <p className="gt-build__label">{unbuilt.length ? "Add a building" : "Your town is built. Tap any building."}</p>
          <div className="gt-build__chips">
            {unbuilt.map((b) => {
              const Icon = ICONS[b];
              return (
                <button key={b} type="button" className="gt-chip gh-slab gh-slab--pill" style={{ "--gt-accent": TOWN_BUILDINGS[b].accent } as React.CSSProperties} onClick={() => build(b)}>
                  <Icon size={15} strokeWidth={2.2} aria-hidden />
                  {TOWN_BUILDINGS[b].plain}
                </button>
              );
            })}
            {!unbuilt.length ? (
              <button
                type="button"
                className="gt-chip gh-slab gh-slab--pill"
                onClick={() => {
                  setBuilt([...STARTER_TOWN]);
                  setSelected("townHall");
                }}
              >
                Start over
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
