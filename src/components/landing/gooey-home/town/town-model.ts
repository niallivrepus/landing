/**
 * **Purpose:** The "Build your town" section's model: the seven building kinds (the app's own plain words and
 * purposes from jokuh-live `frontend/src/bubbles/town/town-city-model.ts` `TOWN_KINDS`, plus the Agents building
 * from Depth lane H1), what each replaces in a team chat, two stage layouts (wide and phone), and the walkers'
 * routes. Pure, no React.
 * **Rules:** plain words, no dashes, OO is intelligence, never name another chat app.
 */

export type TownBuildingKind = "townHall" | "plaza" | "stage" | "library" | "agents" | "market" | "park";

export type TownBuildingSpec = {
  kind: TownBuildingKind;
  /** The big plain word on the roof (app parity). */
  plain: string;
  /** The building's name in town. */
  name: string;
  accent: string;
  does: string;
  /** What it stands in for in a team chat today. */
  replaces: string;
  /** A tiny live moment shown in the card. */
  moment: string;
  soon?: boolean;
};

export const TOWN_BUILDINGS: Record<TownBuildingKind, TownBuildingSpec> = {
  townHall: {
    kind: "townHall",
    plain: "Ask OO",
    name: "Town Hall",
    accent: "#2c81ff",
    does: "Ask OO for help, answers and summaries about your town. It reads the rooms you let it read.",
    replaces: "Search, pinned messages and catch up threads",
    moment: "“What did we decide about the launch date?”",
  },
  plaza: {
    kind: "plaza",
    plain: "Chat",
    name: "Main Square",
    accent: "#0066ff",
    does: "Talk with everyone in the town. Add a building for every topic and walk in to join it.",
    replaces: "Channels",
    moment: "3 new in #launch",
  },
  stage: {
    kind: "stage",
    plain: "Calls",
    name: "Call room",
    accent: "#ff2d55",
    does: "Video and voice calls. Walk in to join, and everyone on the call stands outside so you can see who is there.",
    replaces: "Voice rooms and meeting links",
    moment: "4 people on a call",
  },
  library: {
    kind: "library",
    plain: "Files",
    name: "Library",
    accent: "#9327ff",
    does: "Keep and share documents and photos. Every file the town shares lands on one shelf.",
    replaces: "The shared drive and pinned files",
    moment: "Pitch v4.pdf added",
  },
  agents: {
    kind: "agents",
    plain: "Agents",
    name: "Workshop",
    accent: "#ff7a00",
    does: "Agents with desks doing jobs for the town: draft the week's posts, sort the inbox, take notes. They ask before they act.",
    replaces: "Bots and add ons",
    moment: "Writer drafted 5 posts. Waiting on your yes",
    soon: true,
  },
  market: {
    kind: "market",
    plain: "Shop",
    name: "Shop",
    accent: "#ffb800",
    does: "Offer things and take bookings, right inside your town.",
    replaces: "A separate store page",
    moment: "New booking: Thursday 3 PM",
  },
  park: {
    kind: "park",
    plain: "Quiet room",
    name: "Park",
    accent: "#21dc11",
    does: "A calm place to talk, with fewer alerts.",
    replaces: "Muting a busy channel",
    moment: "Alerts: only mentions",
  },
};

/** Built when the section opens; the rest are empty lots the visitor builds. */
export const STARTER_TOWN: readonly TownBuildingKind[] = ["townHall", "plaza", "stage", "library"];
export const BUILD_ORDER: readonly TownBuildingKind[] = ["townHall", "plaza", "stage", "library", "agents", "market", "park"];

export type Pt = { x: number; y: number };
export type TownLayout = {
  w: number;
  h: number;
  /** Where the ground starts (sky above). */
  horizon: number;
  lots: Record<TownBuildingKind, Pt>;
  /** Blobs (x, y, r) that make the goo island. */
  island: readonly [number, number, number][];
  trees: readonly Pt[];
  scale: number;
};

export const WIDE: TownLayout = {
  w: 1100,
  h: 600,
  horizon: 200,
  scale: 1,
  lots: {
    townHall: { x: 550, y: 330 },
    plaza: { x: 335, y: 285 },
    stage: { x: 765, y: 285 },
    library: { x: 300, y: 465 },
    agents: { x: 800, y: 465 },
    market: { x: 550, y: 505 },
    park: { x: 125, y: 375 },
  },
  island: [
    [550, 390, 230],
    [330, 360, 190],
    [770, 360, 190],
    [160, 395, 140],
    [940, 400, 130],
    [420, 470, 150],
    [680, 470, 150],
  ],
  trees: [
    { x: 975, y: 345 },
    { x: 1010, y: 400 },
    { x: 960, y: 450 },
    { x: 205, y: 290 },
    { x: 450, y: 235 },
    { x: 660, y: 230 },
  ],
};

export const TALL: TownLayout = {
  w: 400,
  h: 650,
  horizon: 150,
  scale: 0.78,
  lots: {
    townHall: { x: 200, y: 370 },
    plaza: { x: 95, y: 265 },
    stage: { x: 305, y: 265 },
    library: { x: 90, y: 480 },
    agents: { x: 310, y: 480 },
    market: { x: 200, y: 590 },
    park: { x: 200, y: 200 },
  },
  island: [
    [200, 380, 175],
    [200, 250, 135],
    [110, 470, 115],
    [290, 470, 115],
    [200, 560, 120],
  ],
  trees: [
    { x: 40, y: 360 },
    { x: 362, y: 360 },
    { x: 55, y: 580 },
    { x: 345, y: 585 },
  ],
};

/** The door a walker stops at (just below the building). */
export function doorOf(l: TownLayout, k: TownBuildingKind): Pt {
  const p = l.lots[k];
  return { x: p.x, y: p.y + 44 * l.scale };
}

export const WALKERS = [
  { name: "Maya", color: "#ff6b6b" },
  { name: "Leo", color: "#ffb800" },
  { name: "Ana", color: "#21c46b" },
  { name: "Kai", color: "#2c81ff" },
  { name: "Rae", color: "#9327ff" },
  { name: "Jo", color: "#ff2d55" },
  { name: "Sam", color: "#00b8d9" },
  { name: "Ivy", color: "#ff7a00" },
] as const;

export const AGENT_JOBS: readonly { to: TownBuildingKind; doing: string; done: string }[] = [
  { to: "library", doing: "Reading the brief", done: "Saved the notes" },
  { to: "plaza", doing: "Reading #launch", done: "Drafted a summary" },
  { to: "townHall", doing: "Checking with OO", done: "Asked you to approve" },
  { to: "market", doing: "Checking bookings", done: "Sent you the list" },
  { to: "stage", doing: "Taking call notes", done: "Notes are in the Library" },
];

/** A seeded random so the town looks the same on every visit. */
export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Path through the square: from → Town Hall's door ring → to (never through a building). */
export function route(l: TownLayout, from: Pt, to: Pt): Pt[] {
  const hall = l.lots.townHall;
  const ring = { x: hall.x + (from.x < hall.x ? -1 : 1) * 70 * l.scale, y: hall.y + 70 * l.scale };
  const ring2 = { x: hall.x + (to.x < hall.x ? -1 : 1) * 70 * l.scale, y: hall.y + 70 * l.scale };
  return ring.x === ring2.x ? [from, ring, to] : [from, ring, ring2, to];
}

export function pathLength(pts: Pt[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return d;
}

export function pointAt(pts: Pt[], dist: number): Pt & { dir: number } {
  let left = dist;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dir: Math.sign(b.x - a.x) || 1 };
    }
    left -= seg;
  }
  const last = pts[pts.length - 1]!;
  return { ...last, dir: 1 };
}
