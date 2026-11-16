import { useId, useMemo } from "react";
import { GooFilter } from "../GooFilter";
import { gooParams, splexSpec, type GooScheme } from "../goo-kit";
import { rng, type TownLayout } from "./town-model";

const CLOUD_GOO = gooParams(60, 55);
const LAND_GOO = gooParams(70, 45);

/** Rough continents on a 1400 × 260 tile (west to east), drawn as goo blobs: soft, not a real map. */
const LAND: readonly [number, number, number, number][] = [
  // the Americas
  [150, 60, 70, 34], [190, 100, 46, 40], [215, 150, 26, 30], [245, 190, 34, 36], [262, 235, 22, 30], [110, 40, 40, 20],
  // Europe and Africa
  [560, 50, 42, 20], [600, 70, 30, 18], [590, 130, 58, 44], [610, 190, 40, 40], [628, 236, 22, 20],
  // Asia
  [760, 55, 120, 34], [860, 80, 80, 40], [800, 120, 44, 28], [930, 120, 34, 24], [905, 165, 18, 22],
  // Australia and islands
  [1040, 200, 50, 28], [985, 160, 14, 10], [1010, 150, 12, 9], [1250, 90, 26, 16],
];

/** One goo cloud: a few beads merged by the house goo with the Splex highlight on top. */
function GooCloud({ id, scheme, w, x, y, dur, delay, scale }: { id: string; scheme: GooScheme; w: number; x: number; y: number; dur: number; delay: number; scale: number }) {
  const fill = scheme === "dark" ? "#c9d4ff" : "#ffffff";
  const h = w * 0.5;
  const spec = useMemo(() => ({ ...splexSpec(scheme), alphaRow: scheme === "dark" ? "0 0 0 0 0.32" : "0 0 0 0 1" }), [scheme]);
  return (
    <span className="gt-cloud" style={{ left: x, top: y, animationDuration: `${dur}s`, animationDelay: `${delay}s`, transform: `scale(${scale})` }} aria-hidden>
      <svg width={w + 40} height={h + 40} viewBox={`-20 -20 ${w + 40} ${h + 40}`}>
        <defs>
          <GooFilter id={id} x={-20} y={-20} width={w + 40} height={h + 40} spec={spec} params={CLOUD_GOO} />
        </defs>
        <g filter={`url(#${id})`}>
          <ellipse cx={w * 0.5} cy={h * 0.72} rx={w * 0.48} ry={h * 0.26} fill={fill} />
          <circle cx={w * 0.32} cy={h * 0.52} r={h * 0.3} fill={fill} />
          <circle cx={w * 0.56} cy={h * 0.38} r={h * 0.38} fill={fill} />
          <circle cx={w * 0.76} cy={h * 0.56} r={h * 0.26} fill={fill} />
        </g>
      </svg>
    </span>
  );
}

/** Wings that really flap: one filled shape whose path morphs up, level, down (same commands, so SMIL tweens it). */
const WING_UP = "M0 2 C-5 -5 -11 -10 -19 -9 C-13 -5 -7 -1 0 4 C7 -1 13 -5 19 -9 C11 -10 5 -5 0 2 Z";
const WING_MID = "M0 2 C-6 -1 -12 -2 -20 0 C-13 2 -7 3 0 4 C7 3 13 2 20 0 C12 -2 6 -1 0 2 Z";
const WING_DOWN = "M0 2 C-5 4 -10 9 -15 13 C-10 8 -6 5 0 4 C6 5 10 8 15 13 C10 9 5 4 0 2 Z";

function Bird({ flap, size }: { flap: number; size: number }) {
  return (
    <svg width={size * 2.2} height={size * 1.4} viewBox="-22 -12 44 28" className="gt-bird__svg">
      <path d={WING_MID} fill="currentColor">
        <animate
          attributeName="d"
          dur={`${flap}s`}
          repeatCount="indefinite"
          values={`${WING_MID};${WING_UP};${WING_MID};${WING_DOWN};${WING_MID}`}
          keyTimes="0;0.25;0.5;0.75;1"
          calcMode="spline"
          keySplines="0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.6 1"
        />
      </path>
      <ellipse cx={0} cy={3} rx={3.2} ry={2.4} fill="currentColor" />
    </svg>
  );
}

/** A small flock in a loose V. Each bird flaps on its own beat, and they all glide a little. */
function Flock({ top, dur, delay, count, size }: { top: number; dur: number; delay: number; count: number; size: number }) {
  return (
    <span className="gt-flock" style={{ top, animationDuration: `${dur}s`, animationDelay: `${delay}s` }} aria-hidden>
      {Array.from({ length: count }, (_, i) => {
        const row = Math.ceil(i / 2);
        const side = i % 2 ? -1 : 1;
        return (
          <span
            key={i}
            className="gt-flock__bird"
            style={{ left: -row * 22, top: i ? side * row * 13 : 0, animationDelay: `${-i * 0.6}s` }}
          >
            <Bird flap={0.62 + i * 0.07} size={size - row * 1.5} />
          </span>
        );
      })}
    </span>
  );
}

/**
 * The sky behind the town, in two layers so night can fall on the world without dimming the lights:
 * `base` = the Earth, goo clouds and birds (darkened by the night tint); `glow` = stars and the Earth's city lights
 * (above the tint, faded in by `--gt-night`). The world is always drawn in its daytime colours; the town's clock
 * (`GooTownLive`) tints it.
 */
export function TownSky({ layout, layer }: { layout: TownLayout; layer: "base" | "glow" }) {
  const uid = useId().replace(/[:]/g, "");
  const scheme: GooScheme = "light";
  const { cx, cy, r } = layout.earth;
  const wide = layout.w > layout.h;
  const starLimit = wide ? 215 : 150;
  const stars = useMemo(() => {
    const rand = rng(42);
    return Array.from({ length: 80 }, () => ({ x: rand() * layout.w, y: rand() * starLimit, s: 0.6 + rand() * 1.7, d: rand() * 4 }));
  }, [layout.w, starLimit]);
  const lights = useMemo(() => {
    const rand = rng(9);
    const out: { x: number; y: number }[] = [];
    for (const [x, y, rx, ry] of LAND) {
      for (let i = 0; i < Math.round((rx * ry) / 200); i++) {
        const a = rand() * Math.PI * 2;
        const d = Math.sqrt(rand()) * 0.8;
        out.push({ x: x + Math.cos(a) * rx * d, y: y + Math.sin(a) * ry * d });
      }
    }
    return out;
  }, []);
  const landSpec = useMemo(() => ({ ...splexSpec(scheme), alphaRow: "0 0 0 0 1" }), [scheme]);

  if (layer === "glow") {
    return (
      <div className="gt-glow-sky" aria-hidden>
        <div className="gt-stars">
          {stars.map((st, i) => (
            <span key={i} style={{ left: st.x, top: st.y, width: st.s, height: st.s, animationDelay: `${-st.d}s` }} />
          ))}
        </div>
        <div className="gt-earth gt-earth--lights" style={{ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }}>
          <div className="gt-earth__spin" style={{ left: r - 700, top: 0 }}>
            {[0, 1].map((k) => (
              <svg key={k} width={1400} height={280} viewBox="0 0 1400 280" style={{ left: k * 1400 }}>
                {lights.map((p, i) => (
                  <circle key={i} cx={p.x} cy={p.y} r={1.4} className="gt-earth__light" style={{ animationDelay: `${-(i % 7) * 0.5}s` }} />
                ))}
              </svg>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="gt-sky" aria-hidden>
      <div className="gt-earth" style={{ left: cx - r, top: cy - r, width: r * 2, height: r * 2 }}>
        <div className="gt-earth__spin" style={{ left: r - 700, top: 0 }}>
          {[0, 1].map((k) => (
            <svg key={k} width={1400} height={280} viewBox="0 0 1400 280" style={{ left: k * 1400 }}>
              <defs>
                <GooFilter id={`gt-land-${uid}-${k}`} x={0} y={0} width={1400} height={280} spec={landSpec} params={LAND_GOO} />
              </defs>
              <g filter={`url(#gt-land-${uid}-${k})`}>
                {LAND.map(([x, y, rx, ry], i) => (
                  <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#72b86a" />
                ))}
              </g>
              {[120, 470, 900, 1180].map((x, i) => (
                <ellipse key={`w-${i}`} cx={x} cy={40 + (i % 2) * 70} rx={110} ry={9} className="gt-earth__wisp" />
              ))}
            </svg>
          ))}
        </div>
        <span className="gt-earth__shade" />
      </div>

      <GooCloud id={`gt-c1-${uid}`} scheme={scheme} w={150} x={-180} y={wide ? 70 : 40} dur={80} delay={-10} scale={1} />
      <GooCloud id={`gt-c2-${uid}`} scheme={scheme} w={110} x={-180} y={wide ? 150 : 120} dur={110} delay={-62} scale={0.8} />
      <GooCloud id={`gt-c3-${uid}`} scheme={scheme} w={190} x={-180} y={wide ? 24 : 10} dur={140} delay={-100} scale={0.9} />
      {wide ? <GooCloud id={`gt-c4-${uid}`} scheme={scheme} w={130} x={-180} y={200} dur={95} delay={-35} scale={0.7} /> : null}

      <Flock top={wide ? 92 : 70} dur={26} delay={-6} count={5} size={11} />
      <Flock top={wide ? 170 : 130} dur={34} delay={-22} count={3} size={9} />
    </div>
  );
}
