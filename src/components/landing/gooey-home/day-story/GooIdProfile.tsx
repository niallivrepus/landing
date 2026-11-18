import { useEffect, useId, useRef, useState } from "react";
import { GooFilter } from "../GooFilter";
import { GOO_ENV_PARAMS, roleColor, splexSpec, type GooScheme } from "../goo-kit";
import { PORTRAIT_N, PORTRAIT_W, ProfilePodsGrid, type ProfileItemProps } from "./ProfilePodsGrid";
import "../../../../styles/day-story.css";

/** A piece of the ID page, placed in stage units and shown at once (it squishes in with the section, see CSS). */
function StaticItem({ a = 0, x, y, w, h, className, children }: ProfileItemProps) {
  return (
    <div className={`gds-i${className ? ` ${className}` : ""}`} style={{ left: x, top: y, width: w, height: h, animationDelay: `${(a * 0.35).toFixed(2)}s` }}>
      {children}
    </div>
  );
}

/** The stage box each layout needs (stage units): the desktop bento reaches past the 390 column on both sides. */
const BOX = {
  wide: { x: -112, w: 608, h: 670 },
  narrow: { x: 0, w: 390, h: 760 },
} as const;

/**
 * **Purpose:** The homepage ID section's centerpiece: the same ID page the "A day with Jokuh" story shows
 * (`ProfilePodsGrid`), static, with the portrait card in its Splex goo rim. Desktop bento at 600 px and up, the phone
 * stack below. Scales to the column. Decorative (`aria-hidden`); the section's copy says what the page does.
 */
export default function GooIdProfile({ scheme }: { scheme: GooScheme }) {
  const uid = useId().replace(/[:]/g, "");
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const ro = new ResizeObserver((entries) => setWidth(entries[entries.length - 1]?.contentRect.width ?? 0));
    ro.observe(el);
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    }, { threshold: 0.15 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);
  const wide = width >= 600;
  const box = wide ? BOX.wide : BOX.narrow;
  const k = width > 0 ? Math.min(1.15, width / box.w) : 0;
  const portrait = wide ? PORTRAIT_W : PORTRAIT_N;
  const [px, py, pw, ph, pr] = portrait;
  return (
    <div ref={ref} className="gh-idprof" style={{ height: box.h * k }} aria-hidden>
      {k > 0 ? (
        <div className={`gds gds--static${seen ? " is-in" : ""}`} style={{ width: box.w, height: box.h, transform: `translateX(-50%) scale(${k})` }}>
          <div className="gds-art" style={{ left: -box.x, width: 390, height: box.h }}>
            <svg className="gds-goo" width={390} height={box.h} viewBox={`0 0 390 ${box.h}`}>
              <defs>
                <GooFilter id={`gip-${uid}`} x={px - 40} y={py - 40} width={pw + 80} height={ph + 80} spec={splexSpec(scheme)} params={GOO_ENV_PARAMS} />
              </defs>
              <g filter={`url(#gip-${uid})`}>
                <rect x={px} y={py} width={pw} height={ph} rx={pr} fill={roleColor(scheme, "base")} />
              </g>
            </svg>
            <ProfilePodsGrid wide={wide} Item={StaticItem} />
          </div>
        </div>
      ) : null}
    </div>
  );
}
