import type { ComponentType, ReactNode } from "react";
import { JokuhOO } from "../../../brand/JokuhOO";
import { FACE, IC, Icon, type Fx } from "./day-story-engine";

/**
 * **Purpose:** The real ID page as the desktop app renders it, shared by "A day with Jokuh" (8:15 am beat) and the
 * homepage ID section: your name, the portrait card (OO capsule and wallet chip on the photo, the Network strip under
 * it), the pods in the real bento (`utils/profile-pod-bento-layout.ts`), then Edit profile and Go Live.
 * Placed in the story's 390 x 720 stage units. `Item` places each piece: the story passes its timed `I` (beat
 * `DB.profile`), the ID section passes a static one (`GooIdProfile`). `wide` = the desktop bento, else the phone stack.
 * Demo data only (`public/day-story/`).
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
  children?: ReactNode;
};

type Rect = [x: number, y: number, w: number, h: number, r: number];
export const PORTRAIT_W: Rect = [42, 100, 300, 300, 44];
/** A narrow host shows the phone ID: the full-width portrait card, then the first pods full width (as 5207 at 375). */
export const PORTRAIT_N: Rect = [14, 84, 362, 300, 44];

type PodKey = "music" | "gallery" | "location" | "spine" | "bubble" | "page" | "blurbs" | "contact";
type Pod = { key: PodKey; a: number; dx: number; dy: number; n: [number, number, number, number]; w: [number, number, number, number] };
/**
 * The ID page's pods filling the real bento (`utils/profile-pod-bento-layout.ts`: 4 × 3 lattice, the profile hero over
 * cols 1–2 / rows 0–1, eight companion slots L0–L2 · B0 B1 · R0–R2), every slot taken by a real pod kind from
 * `PROFILE_POD_CATALOG`. `n` = a narrow host: the phone stack with half-width pairs (`phoneSpan` 1).
 * Each pod is its own tile; goo only drips them into place.
 */
const TILE = 146;
const COL = [-112, 42, 196, 350];
const ROW = [100, 254, 408];
const PODS: Pod[] = [
  { key: "music", a: 0.7, dx: -80, dy: -20, w: [COL[0]!, ROW[0]!, TILE, TILE], n: [14, 392, 177, 96] },
  { key: "gallery", a: 0.8, dx: -80, dy: 0, w: [COL[0]!, ROW[1]!, TILE, TILE], n: [199, 392, 177, 96] },
  { key: "location", a: 0.9, dx: -80, dy: 20, w: [COL[0]!, ROW[2]!, TILE, TILE], n: [14, 494, 177, 96] },
  { key: "bubble", a: 1.0, dx: -20, dy: 50, w: [COL[1]!, ROW[2]!, TILE, TILE], n: [14, 596, 177, 96] },
  { key: "page", a: 1.1, dx: 20, dy: 50, w: [COL[2]!, ROW[2]!, TILE, TILE], n: [199, 596, 177, 96] },
  { key: "spine", a: 1.2, dx: 80, dy: -20, w: [COL[3]!, ROW[0]!, TILE, TILE], n: [199, 494, 177, 96] },
  { key: "contact", a: 1.3, dx: 80, dy: 0, w: [COL[3]!, ROW[1]!, TILE, TILE], n: [14, 392, 0, 0] },
  { key: "blurbs", a: 1.4, dx: 80, dy: 20, w: [COL[3]!, ROW[2]!, TILE, TILE], n: [14, 392, 0, 0] },
];
const podBox = (p: Pod, wide: boolean) => {
  const b = wide ? p.w : p.n;
  return b[2] > 0 ? b : null;
};

export function ProfilePodsGrid({ wide, Item }: { wide: boolean; Item: ComponentType<ProfileItemProps> }) {
  const portrait = wide ? PORTRAIT_W : PORTRAIT_N;
  return (
    <>
      <Item a={0.4} fx="down" x={95} y={50} w={200} h={26} className="gds-center gds-profname">
        You
      </Item>
      <Item a={0.6} fx="fade" x={portrait[0] + 6} y={portrait[1] + 6} w={portrait[2] - 12} h={portrait[3] - 82} className="gds-portrait">
        <img src={FACE("you-portrait")} alt="" draggable={false} />
        <Item a={1.1} fx="pop" className="gds-avatarcap">
          <JokuhOO size={30} />
          <span>
            <i />
            <i />
          </span>
        </Item>
        <Item a={1.2} fx="pop" className="gds-walletchip">
          <strong>$1,284.20</strong>
          <small>↗ 2.1%</small>
        </Item>
      </Item>
      <Item a={1.35} fx="up" x={portrait[0] + 6} y={portrait[1] + portrait[3] - 70} w={portrait[2] - 12} h={62} className="gds-network">
        {["maya", "leo", "june"].map((n) => (
          <img key={n} className="gds-network__bead" src={FACE(n)} alt="" />
        ))}
        <span className="gds-network__label">
          <strong>Network</strong>
          <small>8 connections</small>
        </span>
        {["kenji", "lyra", "malik"].map((n) => (
          <img key={n} className="gds-network__bead" src={FACE(n)} alt="" />
        ))}
      </Item>
      {PODS.map((pod) => {
        const box = podBox(pod, wide);
        if (!box) return null;
        const [x, y, w, h] = box;
        return (
          <Item key={pod.key} a={pod.a + 0.1} fx="snap" sc={0.4} dx={pod.dx} dy={pod.dy} x={x} y={y} w={w} h={h} className={`gds-pod gds-pod--${pod.key}${w > h * 1.6 ? " is-row" : ""}`}>
            {pod.key === "music" ? (
              <>
                <span className="gds-vinyl">
                  <img src={FACE("music")} alt="" />
                </span>
                <span className="gds-track">
                  <span>
                    <strong>Blue Hour</strong>
                    <small>Loma</small>
                  </span>
                  <span className="gds-track__play">
                    <Icon d="M8 5.5v13l10.5-6.5z" size={10} />
                  </span>
                </span>
              </>
            ) : pod.key === "gallery" ? (
              <>
                <span className="gds-strip">
                  <img src={FACE("mood-walk")} alt="" />
                </span>
                <span className="gds-strip__thumbs">
                  <img src={FACE("mood-coast")} alt="" />
                  <img src={FACE("gallery")} alt="" />
                </span>
              </>
            ) : pod.key === "location" ? (
              <>
                <svg className="gds-map" viewBox="0 0 150 140" preserveAspectRatio="xMidYMid slice" aria-hidden>
                  <rect width="150" height="140" fill="#2b2f33" />
                  <path d="M-10 30 C 40 60, 90 20, 160 50" stroke="#1d2024" strokeWidth="16" fill="none" />
                  <path d="M20 -10 C 30 60, 10 100, 40 150" stroke="#1d2024" strokeWidth="12" fill="none" />
                  <path d="M-10 110 C 50 80, 110 120, 160 90" stroke="#5b6066" strokeWidth="7" fill="none" />
                  <path d="M110 -10 C 100 50, 130 90, 120 150" stroke="#3a3f44" strokeWidth="5" fill="none" />
                </svg>
                <span className="gds-map__dot" />
                <span className="gds-map__city">Echo Park</span>
              </>
            ) : pod.key === "spine" ? (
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
            ) : pod.key === "bubble" ? (
              <>
                <span className="gds-bubbledisc">
                  <Icon d="M12 12m-1 0a1 1 0 1 0 2 0a3 3 0 1 0-6 0a5 5 0 1 0 10 0" size={22} />
                </span>
                <span className="gds-bubblepill">
                  <strong>Tulum crew</strong>
                  <small>3 members</small>
                </span>
              </>
            ) : pod.key === "page" ? (
              <>
                <strong className="gds-podtitle">My page</strong>
                <small className="gds-page__text">Trips, film photos and the coffee spots I keep going back to.</small>
                <span className="gds-page__open">
                  <span className="gds-contactpod__icon">
                    <Icon d={IC.doc} size={12} />
                  </span>
                  Open page
                </span>
              </>
            ) : pod.key === "blurbs" ? (
              <>
                <span className="gds-orbits">
                  <i />
                  <i />
                  <i />
                  <img src={FACE("you")} alt="" />
                </span>
                <span className="gds-orbits__bubble">Lake loop after a good day.</span>
              </>
            ) : (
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
            )}
          </Item>
        );
      })}
      <Item a={2.0} fx="up" x={wide ? 138 : 50} y={wide ? 566 : 702} w={wide ? 114 : 130} h={wide ? 34 : 40} className="gds-editpill gds-sq">
        Edit profile
      </Item>
      <Item a={2.1} fx="up" x={wide ? 126 : 196} y={wide ? 606 : 700} w={wide ? 138 : 144} h={wide ? 46 : 44} className="gds-golive">
        <Icon d={IC.radio} size={18} /> Go Live
      </Item>
    </>
  );
}
