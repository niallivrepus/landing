import { useId, type ComponentType, type ReactNode, type Ref } from "react";
import { JokuhOO } from "../../../brand/JokuhOO";
import { GooFilter } from "../GooFilter";
import { GOO_ENV_PARAMS, roleColor, splexSpec, type GooScheme } from "../goo-kit";
import { IC, Icon, type Fx } from "./day-story-engine";
import { packPods, STORY_YOU, type Box, type IdPerson, type PodKey } from "./id-cast";

/**
 * **Purpose:** The real ID page as the app renders it today, shared by "A day with Jokuh" (8:15 am beat) and the
 * homepage ID section: the name, the ID pod (photo with the OO pet HUD bottom left and the Wallet HUD bottom right, the
 * Network strip under it, the role badge sticker on its corner), the pods in the real bento
 * (`utils/profile-pod-bento-layout.ts`), then the Edit · Settings · Share goo pod and the goo Go Live hero.
 * Placed in the story's 390 x 720 stage units. `Item` places each piece: the story passes its timed `I` (beat
 * `DB.profile`), the ID section passes its live one (`GooIdProfile`, which also moves the pods: `boxes`).
 * `wide` = the desktop bento, else the phone stack. Demo data only (`id-cast.ts`).
 * **Parity (jokuh-live web):** `components/pods/IDPage.tsx` (`IdPodProfilePhotoOoPetHud`, `IdPodProfilePhotoWalletHud`),
 * `gooey/goo-surfaces/goo-hud-capsule.tsx`, `pods/IdGooActionPod.tsx`, `gooey/goo-surfaces/goo-go-live-hero.tsx`,
 * `pods/ProfileRoleBadge.tsx`, `demo/DemoIdSurface.tsx`.
 */

export type ProfileItemProps = {
  a?: number;
  fx?: Fx;
  sc?: number;
  dx?: number;
  dy?: number;
  x?: number;
  y?: number;
  w?: number;
  h?: number;
  className?: string;
  /** Set on bento pods: the live ID section moves pods by this key. */
  pod?: PodKey;
  children?: ReactNode;
};

type Rect = [x: number, y: number, w: number, h: number, r: number];
export const PORTRAIT_W: Rect = [42, 100, 300, 300, 44];
/** A narrow host shows the phone ID: the full-width portrait card, then the first pods full width (as 5207 at 375). */
export const PORTRAIT_N: Rect = [14, 84, 362, 300, 44];

/** Where the foot pieces sit (stage units): the Edit · Settings · Share pod, then Go Live under it. */
export const FOOT = {
  wide: { pod: [114, 566, 162, 46] as Box, live: [115, 626, 160, 50] as Box },
  narrow: { pod: [22, 702, 162, 46] as Box, live: [198, 700, 170, 50] as Box },
};

/** When a pod lands (story timing) and where it drips in from. */
const ENTRY: Record<PodKey, { a: number; dx: number; dy: number }> = {
  music: { a: 0.7, dx: -80, dy: -20 },
  gallery: { a: 0.8, dx: -80, dy: 0 },
  location: { a: 0.9, dx: -80, dy: 20 },
  bubble: { a: 1.0, dx: -20, dy: 50 },
  page: { a: 1.1, dx: 20, dy: 50 },
  spine: { a: 1.2, dx: 80, dy: -20 },
  contact: { a: 1.3, dx: 80, dy: 0 },
  blurbs: { a: 1.4, dx: 80, dy: 20 },
};
export const POD_KEYS = Object.keys(ENTRY) as PodKey[];

const PENCIL = "M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4";

/** A small static goo body under crisp content (the app's `GooSurfaceStage` beads): Splex glass, drawn once. */
function GooBody({ w, h, scheme, pad = 14, children }: { w: number; h: number; scheme: GooScheme; pad?: number; children: ReactNode }) {
  const uid = useId().replace(/[:]/g, "");
  return (
    <svg className="gds-goobody" width={w + pad * 2} height={h + pad * 2} viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} style={{ left: -pad, top: -pad }} aria-hidden>
      <defs>
        <GooFilter id={`gb-${uid}`} x={-pad} y={-pad} width={w + pad * 2} height={h + pad * 2} spec={splexSpec(scheme)} params={GOO_ENV_PARAMS} />
      </defs>
      <g filter={`url(#gb-${uid})`}>{children}</g>
    </svg>
  );
}

/** The goo HUD capsule (`goo-hud-capsule.tsx`): a 40 tall capsule with a round 48 disc bead merged on one end. */
function HudCapsule({ w, side, core }: { w: number; side: "leading" | "trailing"; core?: string }) {
  const base = roleColor("dark", "base");
  const discX = side === "leading" ? 24 : w - 24;
  const farX = side === "leading" ? w : 0;
  const x0 = Math.min(discX, farX);
  const cw = Math.abs(farX - discX);
  return (
    <GooBody w={w} h={48} scheme="dark">
      <rect x={x0} y={4} width={cw} height={40} rx={20} fill={base} />
      <circle cx={discX} cy={24} r={25} fill={base} />
      {core ? <rect x={x0 + (side === "leading" ? 14 : 4)} y={14} width={Math.max(0, cw - 26)} height={20} rx={10} fill={core} /> : null}
    </GooBody>
  );
}

/** The Wallet HUD's piggy disc (`utils/icons.tsx` `WalletPiggyBankAvatarIcon`). */
function Piggy({ size = 30 }: { size?: number }) {
  const uid = useId().replace(/[:]/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <defs>
        <linearGradient id={`pb-${uid}`} x1="4" y1="4.6" x2="20.4" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FD8CAD" />
          <stop offset="1" stopColor="#ED6189" />
        </linearGradient>
        <linearGradient id={`pc-${uid}`} x1="11.7" y1="-0.3" x2="20.3" y2="8.3" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FFC04D" />
          <stop offset="1" stopColor="#EB8F1A" />
        </linearGradient>
      </defs>
      <path d="M1.6 12.4C0.6 12.2 0.9 10.2 3.6 10.6C5.4 10.7 5.1 12.7 3.9 12.9" stroke="#000" strokeWidth="1.2" strokeLinecap="round" />
      {[6.3, 9.3, 14.3, 17.3].map((x) => (
        <rect key={x} x={x} y="17.2" width="2.4" height="3.6" rx="1.1" fill="#FD8CAD" stroke="#000" strokeWidth="0.9" />
      ))}
      <path d="M16.4 3.6 L19.6 2.4 L19.1 6.1 Z" fill="#ED6189" stroke="#000" strokeWidth="0.9" strokeLinejoin="round" />
      <path
        d="M4.2 12.0C4.2 7.6 7.6 4.6 12.0 4.6C17.0 4.6 20.4 7.8 20.4 12.4C20.4 15.6 19.2 17.9 17.4 19.2L17.4 21.0L14.6 21.0L14.6 19.6C12.9 20.0 11.1 20.0 9.4 19.6L9.4 21.0L6.6 21.0L6.6 19.0C4.6 17.6 2.2 16.4 2.2 13.6C2.2 12.6 3.1 12.0 4.2 12.0Z"
        fill={`url(#pb-${uid})`}
        stroke="#000"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <circle cx="8.4" cy="9.8" r="0.75" fill="rgba(0,0,0,.75)" />
      <circle cx="4.4" cy="13.4" r="0.55" fill="rgba(0,0,0,.35)" />
      <circle cx="15.1" cy="4.4" r="4.3" fill={`url(#pc-${uid})`} stroke="#000" strokeWidth="1" />
      <text x="15.1" y="6.9" fontSize="6.6" fontWeight="700" textAnchor="middle" fill="#EB8F1A">
        $
      </text>
    </svg>
  );
}

/** The Go Live hero's broadcast glyph (`ProfileGoLiveHero.tsx` `GoLiveHeroGlyph`). */
function GoLiveGlyph() {
  return (
    <svg width="20" height="20" fill="none" viewBox="0 0 24 24" aria-hidden>
      <path d="M19.1414 5.00003C20.9097 6.80378 22 9.27458 22 12C22 14.7578 20.8836 17.2549 19.0782 19.064M5 19.1415C3.14864 17.3265 2 14.7974 2 12C2 9.235 3.12222 6.73208 4.93603 4.92188" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.2849 8.04397C17.3458 9.05877 18 10.4488 18 11.9822C18 13.5338 17.3302 14.9386 16.2469 15.9564M7.8 16C6.68918 14.9789 6 13.556 6 11.9822C6 10.4266 6.67333 9.01843 7.76162 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" />
    </svg>
  );
}

function PodFace({ pod, person }: { pod: PodKey; person: IdPerson }) {
  switch (pod) {
    case "music":
      return (
        <>
          <span className="gds-vinyl">
            <img src={person.music.cover} alt="" />
          </span>
          <span className="gds-track">
            <span>
              <strong>{person.music.title}</strong>
              <small>{person.music.artist}</small>
            </span>
            <span className="gds-track__play">
              <Icon d="M8 5.5v13l10.5-6.5z" size={10} />
            </span>
          </span>
        </>
      );
    case "gallery":
      return (
        <>
          <span className="gds-strip">
            <img src={person.gallery[0]} alt="" />
          </span>
          <span className="gds-strip__thumbs">
            <img src={person.gallery[1]} alt="" />
            <img src={person.gallery[2]} alt="" />
          </span>
        </>
      );
    case "location":
      return (
        <>
          <svg className="gds-map" viewBox="0 0 150 140" preserveAspectRatio="xMidYMid slice" aria-hidden>
            <rect width="150" height="140" fill="#2b2f33" />
            <path d="M-10 30 C 40 60, 90 20, 160 50" stroke="#1d2024" strokeWidth="16" fill="none" />
            <path d="M20 -10 C 30 60, 10 100, 40 150" stroke="#1d2024" strokeWidth="12" fill="none" />
            <path d="M-10 110 C 50 80, 110 120, 160 90" stroke="#5b6066" strokeWidth="7" fill="none" />
            <path d="M110 -10 C 100 50, 130 90, 120 150" stroke="#3a3f44" strokeWidth="5" fill="none" />
          </svg>
          <span className="gds-map__dot" />
          <span className="gds-map__city">{person.place}</span>
        </>
      );
    case "spine":
      return (
        <>
          <strong className="gds-podtitle">Spine</strong>
          <span className="gds-spinepod">
            <span className="gds-spinepod__day">
              <small>Sun</small>
              <i />
              18
            </span>
            <span className="gds-spinepod__day is-today">
              <small>Mon</small>
              <i />
              19
            </span>
            <span className="gds-spinepod__dots">
              {Array.from({ length: 11 }, (_, i) => (
                <i key={i} className={i === 8 || i === 9 ? "is-on" : undefined} />
              ))}
            </span>
            <span className="gds-spinepod__day">
              <small>Tue</small>
              <i />
              20
            </span>
          </span>
          <small className="gds-spinepod__foot">Activity · Book a time</small>
        </>
      );
    case "bubble":
      return (
        <>
          <span className="gds-bubbledisc">
            <Icon d="M12 12m-1 0a1 1 0 1 0 2 0a3 3 0 1 0-6 0a5 5 0 1 0 10 0" size={22} />
          </span>
          <span className="gds-bubblepill">
            <strong>{person.bubble.name}</strong>
            <small>{person.bubble.members} members</small>
          </span>
        </>
      );
    case "page":
      return (
        <>
          <strong className="gds-podtitle">{person.page.title}</strong>
          <small className="gds-page__text">{person.page.text}</small>
          <span className="gds-page__open">
            <span className="gds-contactpod__icon">
              <Icon d={IC.doc} size={12} />
            </span>
            Open page
          </span>
        </>
      );
    case "blurbs":
      return (
        <>
          <span className="gds-orbits">
            <i />
            <i />
            <i />
            <img src={person.face} alt="" />
          </span>
          <span className="gds-orbits__bubble">{person.blurb}</span>
        </>
      );
    default:
      return (
        <span className="gds-contactpod">
          <span className="gds-contactpod__half">
            <span className="gds-contactpod__icon">
              <Icon d={IC.chat} size={13} />
            </span>
            <span>
              <strong>Chat</strong>
              <small>No connection needed</small>
            </span>
          </span>
          <span className="gds-contactpod__link" />
          <span className="gds-contactpod__half">
            <span className="gds-contactpod__icon">
              <Icon d={IC.mail} size={13} />
            </span>
            <strong>Mail</strong>
          </span>
        </span>
      );
  }
}

export function ProfilePodsGrid({
  wide,
  Item,
  person = STORY_YOU,
  boxes,
  scheme = "dark",
  onGoLive,
  goLiveRef,
}: {
  wide: boolean;
  Item: ComponentType<ProfileItemProps>;
  person?: IdPerson;
  /** Each pod's box (stage units); `null` = not on the page. Default: the person's first arrangement. */
  boxes?: Map<PodKey, Box | null>;
  scheme?: GooScheme;
  /** When set, Go Live is a real button (the homepage ID section opens its demo Orb). */
  onGoLive?: () => void;
  goLiveRef?: Ref<HTMLButtonElement>;
}) {
  const portrait = wide ? PORTRAIT_W : PORTRAIT_N;
  const layout = boxes ?? packPods(person.steps[0]!, wide);
  const foot = wide ? FOOT.wide : FOOT.narrow;
  const up = person.wallet.change >= 0;
  const base = roleColor(scheme, "base");
  const [lw, lh] = [foot.live[2], foot.live[3]];
  const liveBody = (
    <>
      <GooBody w={lw} h={lh} scheme={scheme} pad={18}>
        <rect x={3} y={2} width={lw - 6} height={lh - 4} rx={(lh - 4) / 2} fill={base} />
        <rect x={lw * 0.19} y={lh * 0.22} width={lw * 0.62} height={lh * 0.56} rx={lh * 0.28} fill={roleColor(scheme, "go")} />
      </GooBody>
      <span className="gds-golive2__content">
        <GoLiveGlyph />
        Go Live
      </span>
    </>
  );
  return (
    <>
      <Item a={0.4} fx="down" x={45} y={50} w={300} h={26} className="gds-center gds-profname">
        <span className="gid-fade">{person.name}</span>
      </Item>
      <Item a={0.6} fx="fade" x={portrait[0] + 6} y={portrait[1] + 6} w={portrait[2] - 12} h={portrait[3] - 82} className="gds-portrait">
        <img className="gid-fade" src={person.portrait} alt="" draggable={false} />
        <Item a={1.1} fx="pop" className="gds-hud gds-hud--oo">
          <HudCapsule w={104} side="leading" />
          <span className="gds-hud__disc">
            <JokuhOO size={34} />
          </span>
          <span className="gds-hud__bars">
            <i />
            <i />
          </span>
        </Item>
        <Item a={1.2} fx="pop" className="gds-hud gds-hud--wallet">
          <HudCapsule w={136} side="trailing" core="rgba(255, 255, 255, 0.16)" />
          <span className="gds-hud__col gid-fade" title="Demo wallet balance">
            <strong>{person.wallet.balance}</strong>
            <small data-up={up ? "true" : "false"}>
              {up ? "↗" : "↘"} {Math.abs(person.wallet.change).toFixed(1)}%
            </small>
          </span>
          <span className="gds-hud__disc">
            <Piggy size={30} />
          </span>
        </Item>
      </Item>
      <Item a={1.35} fx="up" x={portrait[0] + 6} y={portrait[1] + portrait[3] - 70} w={portrait[2] - 12} h={62} className="gds-network">
        {person.network.slice(0, 3).map((n, i) => (
          <img key={`l${i}`} className="gds-network__bead gid-fade" src={n} alt="" />
        ))}
        <span className="gds-network__label">
          <strong>Network</strong>
          <small className="gid-fade">{person.connections} connections</small>
        </span>
        {person.network.slice(3).map((n, i) => (
          <img key={`r${i}`} className="gds-network__bead gid-fade" src={n} alt="" />
        ))}
      </Item>
      {person.role ? (
        <Item a={1.5} fx="pop" x={portrait[0] + portrait[2] - 170} y={portrait[1] + portrait[3] - 30} w={176} h={44} className="gds-rolebadge-host">
          <span
            className="gds-rolebadge gid-fade"
            style={{ ["--badge-fill" as string]: person.role.fill, ["--badge-rim" as string]: person.role.rim, ["--badge-ink" as string]: person.role.ink }}
          >
            {person.role.label}
          </span>
        </Item>
      ) : null}
      {POD_KEYS.map((key) => {
        const box = layout.get(key);
        if (!box && !boxes) return null;
        const [x, y, w, h] = box ?? [0, 0, 0, 0];
        const e = ENTRY[key];
        return (
          <Item
            key={key}
            pod={key}
            a={e.a + 0.1}
            fx="snap"
            sc={0.4}
            dx={e.dx}
            dy={e.dy}
            x={x}
            y={y}
            w={w}
            h={h}
            className={`gds-pod gds-pod--${key}${w > h * 1.6 ? " is-row" : ""}${w > 0 && h > w * 1.6 ? " is-tall" : ""}`}
          >
            <PodFace pod={key} person={person} />
          </Item>
        );
      })}
      <Item a={2.0} fx="up" x={foot.pod[0]} y={foot.pod[1]} w={foot.pod[2]} h={foot.pod[3]} className="gds-actionpod">
        <GooBody w={162} h={46} scheme={scheme}>
          <rect x={9} y={11} width={144} height={24} rx={12} fill={base} />
          {[0, 1, 2].map((i) => (
            <circle key={i} cx={23 + i * 58} cy={23} r={23} fill={base} />
          ))}
        </GooBody>
        {[PENCIL, IC.gear, IC.share].map((d) => (
          <span key={d} className="gds-actionpod__bead">
            <Icon d={d} size={18} />
          </span>
        ))}
      </Item>
      <Item a={2.1} fx="up" x={foot.live[0]} y={foot.live[1]} w={foot.live[2]} h={foot.live[3]} className="gds-golive2">
        {onGoLive ? (
          <button ref={goLiveRef} type="button" className="gds-golive2__btn" onClick={onGoLive} aria-haspopup="dialog" aria-label={`Go Live as ${person.name}, demo`}>
            {liveBody}
          </button>
        ) : (
          liveBody
        )}
      </Item>
    </>
  );
}

/** The photos the ID page shows for a person (preloaded before the live section switches to them). */
export function personImages(p: IdPerson): string[] {
  return [p.portrait, p.face, p.music.cover, ...p.gallery, ...p.network];
}
