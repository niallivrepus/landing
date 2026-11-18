/**
 * **Purpose:** The "Build your town" section's model. One town holds your community (the front, open to everyone)
 * and your team (the back, behind the hedge). Building words follow the app's town kinds (jokuh-live
 * `frontend/src/bubbles/town/town-city-model.ts` `TOWN_KINDS`), the front door follows `TownPublicFront`, the
 * visitor view follows Town settings "See it as a visitor", the Workshop is Depth lane H1. Two stage layouts (wide,
 * phone), the people (Agents of Chaos portraits) and their routes. Pure, no React. Demo data only.
 * **Rules:** grandma words, no dashes, OO is intelligence, never name another chat app.
 */

export type TownBuildingKind = "gate" | "plaza" | "stage" | "market" | "townHall" | "team" | "library" | "agents";
export type TownSide = "front" | "back" | "both";
export type TownView = "team" | "visitor" | "owner";

export type SceneLine = { who?: TownPersonId | "oo" | "baby"; text: string; strong?: boolean };
export type TownScene = { lines: SceneLine[]; chips?: string[] };

export type TownBuildingSpec = {
  kind: TownBuildingKind;
  plain: string;
  name: string;
  accent: string;
  side: TownSide;
  does: string;
  /** What this replaces today, in plain words. */
  instead: string;
  scene: TownScene;
  /** A different moment when a visitor looks (Town Hall answers visitors too). */
  visitorScene?: TownScene;
  soon?: boolean;
};

export type TownPersonId = "kenji" | "maya" | "rowan" | "lyra" | "june" | "sloane" | "malik" | "lekishon";
export type TownPerson = {
  id: TownPersonId;
  name: string;
  face: string;
  side: "back" | "front";
  shares: string;
  promise: string;
};

/** The homepage's demo people (`public/day-story/`), so the town shows the same faces as the rest of the journey. */
const FACE = "/day-story";
export const PEOPLE: readonly TownPerson[] = [
  { id: "kenji", name: "Kenji Sato", face: `${FACE}/kenji.webp`, side: "back", shares: "48 messages · 3 calls · 5 files", promise: "Sends the deck Friday" },
  { id: "maya", name: "Maya Chen", face: `${FACE}/maya.webp`, side: "back", shares: "62 messages · 4 calls · 2 files", promise: "Picks the launch day" },
  { id: "rowan", name: "Rowan Kessler", face: `${FACE}/rowan.webp`, side: "back", shares: "21 messages · 2 calls", promise: "Checks the venue Thursday" },
  { id: "lyra", name: "Lyra Bloom", face: `${FACE}/lyra.webp`, side: "back", shares: "33 messages · 1 call · 9 photos", promise: "Books the venue" },
  { id: "june", name: "June Rossi", face: `${FACE}/june.webp`, side: "front", shares: "Joined today", promise: "Going to Saturday's meetup" },
  { id: "sloane", name: "Sloane Marigold", face: `${FACE}/sloane.webp`, side: "front", shares: "12 messages · 1 booking", promise: "Going to Saturday's meetup" },
  { id: "malik", name: "Malik Al Rashid", face: `${FACE}/malik.webp`, side: "front", shares: "30 messages in the Main Square", promise: "Asked about the meetup" },
  { id: "lekishon", name: "Lekishon", face: `${FACE}/lekishon.webp`, side: "front", shares: "8 messages · 2 photos", promise: "Shared the meetup photos" },
];
export const personById = (id: TownPersonId) => PEOPLE.find((p) => p.id === id)!;

export const TOWN_BUILDINGS: Record<TownBuildingKind, TownBuildingSpec> = {
  gate: {
    kind: "gate",
    plain: "Front door",
    name: "Welcome",
    accent: "#ff5fa2",
    side: "front",
    does: "Where new people walk in. Your welcome and your town rules are right at the door.",
    instead: "An invite link and a welcome post nobody reads",
    scene: { lines: [{ who: "june", text: "June just walked in", strong: true }, { text: "She read the town rules and said hi in the Main Square." }], chips: ["Say welcome"] },
  },
  plaza: {
    kind: "plaza",
    plain: "Main Square",
    name: "Chat",
    accent: "#0066ff",
    side: "front",
    does: "Your community talks here. Anyone in town can join, and nobody needs a second app.",
    instead: "A separate community app",
    scene: { lines: [{ who: "malik", text: "Is the meetup still on Saturday?" }, { who: "kenji", text: "Yes! 6 PM at the Stage." }] },
  },
  stage: {
    kind: "stage",
    plain: "Stage",
    name: "Calls",
    accent: "#ff2d55",
    side: "both",
    does: "Calls and live events. Walk in to join. When it ends, the notes and who promised what are saved for you.",
    instead: "A separate video app, and notes nobody writes",
    scene: { lines: [{ text: "Call ended · 24 min · 6 people", strong: true }, { who: "kenji", text: "Kenji sends the deck Friday" }, { who: "lyra", text: "Lyra books the venue" }], chips: ["Notes are in the Library"] },
  },
  market: {
    kind: "market",
    plain: "Shop",
    name: "Tickets",
    accent: "#ffb800",
    side: "front",
    does: "Sell things and take bookings. Every booking lands on the right day for everyone.",
    instead: "A store page and a calendar that never match",
    scene: { lines: [{ who: "sloane", text: "Sloane booked a ticket", strong: true }, { text: "On your day: Saturday 6 PM, Meetup, 24 going" }] },
  },
  townHall: {
    kind: "townHall",
    plain: "Ask OO",
    name: "Town Hall",
    accent: "#2c81ff",
    side: "both",
    does: "Ask OO anything about your town. It remembers what you decided, and answers visitors' questions at the front.",
    instead: "Scrolling back for an hour to find what you decided",
    scene: { lines: [{ who: "maya", text: "What did we decide about launch day?" }, { who: "oo", text: "Thursday the 20th. You decided it in the Team room, Nov 12 at 3:12 PM." }] },
    visitorScene: { lines: [{ who: "sloane", text: "When is the next meetup?" }, { who: "oo", text: "Saturday at 6 PM on the Stage. Want a reminder?" }], chips: ["Remind me"] },
  },
  team: {
    kind: "team",
    plain: "Team room",
    name: "Just your team",
    accent: "#00b8a9",
    side: "back",
    does: "Your team's own room, behind the hedge. Visitors never see it. You walk between both sides in one tap.",
    instead: "A second workspace just for the team",
    scene: { lines: [{ who: "maya", text: "Can we move launch to Thursday?" }, { who: "rowan", text: "Works for me. I'll tell the venue." }] },
  },
  library: {
    kind: "library",
    plain: "Library",
    name: "Files",
    accent: "#9327ff",
    side: "back",
    does: "Every file and photo from every room and call, on one shelf, with who shared it and when.",
    instead: "A shared drive nobody can search",
    scene: { lines: [{ who: "kenji", text: "Launch deck v4", strong: true }, { text: "From Thursday's call in the Stage" }, { who: "lekishon", text: "Meetup photos · 38" }] },
  },
  agents: {
    kind: "agents",
    plain: "Workshop",
    name: "Agents",
    accent: "#ff7a00",
    side: "back",
    does: "Agents with desks doing jobs for the town: write the week's posts, welcome new people, take notes. They ask before they act.",
    instead: "Bots that only answer when you ping them",
    scene: { lines: [{ who: "baby", text: "I wrote this week's 5 posts for the Main Square. Post them?" }], chips: ["Yes", "Change"] },
    soon: true,
  },
};

export const STARTER_TOWN: readonly TownBuildingKind[] = ["gate", "plaza", "townHall", "team", "library"];
export const BUILD_ORDER: readonly TownBuildingKind[] = ["gate", "plaza", "stage", "market", "townHall", "team", "library", "agents"];

export type Pt = { x: number; y: number };
export type TownLayout = {
  w: number;
  h: number;
  scale: number;
  lots: Record<TownBuildingKind, Pt>;
  island: readonly [number, number, number, number][];
  hedge: readonly Pt[];
  /** The team side, for the visitor frost (x, y, w, h). */
  back: { x: number; y: number; w: number; h: number };
  trees: readonly Pt[];
  earth: { cx: number; cy: number; r: number };
  sign: Pt;
};

export const WIDE: TownLayout = {
  w: 1100,
  h: 660,
  scale: 1,
  lots: {
    gate: { x: 120, y: 395 },
    plaza: { x: 300, y: 300 },
    stage: { x: 285, y: 470 },
    market: { x: 470, y: 500 },
    townHall: { x: 550, y: 335 },
    team: { x: 800, y: 290 },
    library: { x: 800, y: 465 },
    agents: { x: 975, y: 390 },
  },
  island: [
    [550, 390, 250, 150],
    [300, 375, 230, 140],
    [810, 375, 240, 140],
    [120, 410, 110, 80],
    [985, 405, 115, 85],
    [430, 480, 160, 80],
    [690, 480, 160, 80],
  ],
  hedge: [
    { x: 680, y: 245 }, { x: 676, y: 290 }, { x: 684, y: 335 }, { x: 688, y: 460 }, { x: 680, y: 505 },
  ],
  back: { x: 668, y: 200, w: 432, h: 360 },
  trees: [
    { x: 205, y: 255 }, { x: 420, y: 250 }, { x: 70, y: 350 }, { x: 390, y: 410 }, { x: 900, y: 255 }, { x: 1030, y: 345 },
  ],
  earth: { cx: 550, cy: 1720, r: 1260 },
  sign: { x: 550, y: 96 },
};

export const TALL: TownLayout = {
  w: 400,
  h: 880,
  scale: 0.78,
  lots: {
    agents: { x: 200, y: 200 },
    team: { x: 88, y: 275 },
    library: { x: 312, y: 275 },
    townHall: { x: 200, y: 420 },
    plaza: { x: 85, y: 520 },
    stage: { x: 315, y: 520 },
    market: { x: 115, y: 640 },
    gate: { x: 290, y: 650 },
  },
  island: [
    [200, 250, 175, 105],
    [200, 420, 180, 115],
    [200, 580, 180, 120],
  ],
  hedge: [
    { x: 40, y: 345 }, { x: 72, y: 340 }, { x: 104, y: 338 }, { x: 136, y: 340 },
    { x: 264, y: 340 }, { x: 296, y: 338 }, { x: 328, y: 340 }, { x: 360, y: 345 },
  ],
  back: { x: 0, y: 130, w: 400, h: 222 },
  trees: [{ x: 40, y: 450 }, { x: 362, y: 450 }, { x: 200, y: 700 }],
  earth: { cx: 200, cy: 1330, r: 600 },
  sign: { x: 200, y: 98 },
};

/** The door a person stops at (just below the building). */
export function doorOf(l: TownLayout, k: TownBuildingKind): Pt {
  const p = l.lots[k];
  // Town Hall's door is below the Ask OO pill, so people never stand on it.
  return { x: p.x, y: p.y + (k === "townHall" ? 96 : 46) * l.scale };
}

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
  const hall = doorOf(l, "townHall");
  // Walk around the Town Hall plaque, never over it: the ring sits left or right of its door.
  const off = (l.w > l.h ? 60 : 82) * l.scale;
  const side = (p: Pt) => (p.x < hall.x ? -1 : 1);
  const a = { x: hall.x + side(from) * off, y: hall.y - 12 * l.scale };
  const b = { x: hall.x + side(to) * off, y: hall.y - 12 * l.scale };
  return a.x === b.x && a.y === b.y ? [from, a, to] : [from, a, b, to];
}

export function pathLength(pts: Pt[]): number {
  let d = 0;
  for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return d;
}

export function pointAt(pts: Pt[], dist: number): Pt {
  let left = dist;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, left / seg) : 1;
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    left -= seg;
  }
  return pts[pts.length - 1]!;
}

/** Where each person may walk: your team goes everywhere, the community stays at the front. */
export function placesFor(p: TownPerson, built: readonly TownBuildingKind[]): TownBuildingKind[] {
  return built.filter((b) => b !== "agents" && (p.side === "back" || TOWN_BUILDINGS[b].side !== "back"));
}

export const AGENT_JOBS: readonly { to: TownBuildingKind; done: string }[] = [
  { to: "plaza", done: "Drafted 5 posts" },
  { to: "gate", done: "Welcomed June" },
  { to: "stage", done: "Took the call notes" },
  { to: "library", done: "Filed the deck" },
  { to: "townHall", done: "Waiting on your yes" },
];

/* ── Grass: tufts, flowers, stones and light/dark patches, scattered on the island away from buildings + paths ── */

export type Grass = {
  tufts: { x: number; y: number; s: number; flip: boolean; tone: number }[];
  flowers: { x: number; y: number; c: string }[];
  stones: { x: number; y: number; r: number }[];
  patches: { x: number; y: number; rx: number; ry: number; light: boolean }[];
};

const FLOWER_COLORS = ["#ffffff", "#ffd84d", "#ff8fc1", "#b9a4ff", "#ff9b5e"];

function segDist(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}

export function grassFor(l: TownLayout): Grass {
  const rand = rng(l.w * 31 + l.h);
  const inside = (p: Pt, margin: number) =>
    l.island.some(([cx, cy, rx, ry]) => ((p.x - cx) / (rx - margin)) ** 2 + ((p.y - cy) / (ry - margin * 0.7)) ** 2 < 1);
  const hall = doorOf(l, "townHall");
  const clear = (p: Pt, pad: number) =>
    BUILD_ORDER.every((k) => {
      const c = l.lots[k];
      if (Math.hypot((p.x - c.x) * 0.9, p.y - (c.y - 10 * l.scale)) < (k === "townHall" ? 92 : 58) * l.scale + pad) return false;
      return k === "townHall" || segDist(p, { x: hall.x, y: hall.y + 16 * l.scale }, doorOf(l, k)) > 13 * l.scale + pad;
    }) && l.hedge.every((h) => Math.hypot(p.x - h.x, p.y - h.y) > 18 * l.scale);
  const pick = (n: number, margin: number, pad: number) => {
    const out: Pt[] = [];
    for (let tries = 0; out.length < n && tries < n * 30; tries++) {
      const p = { x: rand() * l.w, y: rand() * l.h };
      if (inside(p, margin) && clear(p, pad)) out.push(p);
    }
    return out;
  };
  const area = l.w * l.h;
  return {
    patches: pick(Math.round(area / 30000), 30, -30).map((p) => ({ ...p, rx: (30 + rand() * 50) * l.scale, ry: (12 + rand() * 18) * l.scale, light: rand() > 0.45 })),
    tufts: pick(Math.round(area / 4400), 10, 4).map((p) => ({ ...p, s: (0.7 + rand() * 0.6) * l.scale, flip: rand() > 0.5, tone: rand() })),
    flowers: pick(Math.round(area / 11000), 14, 6).map((p) => ({ ...p, c: FLOWER_COLORS[Math.floor(rand() * FLOWER_COLORS.length)]! })),
    stones: pick(Math.round(area / 40000), 16, 6).map((p) => ({ ...p, r: (2.5 + rand() * 3) * l.scale })),
  };
}

/* ── The owner's morning: OO keeps you in the loop. Each line opens the place or person it is about. ── */

export type BriefLine = { text: string; to: TownBuildingKind | TownPersonId; needs?: TownBuildingKind };
export const OWNER_BRIEF: readonly BriefLine[] = [
  { text: "3 calls yesterday. Notes and promises are saved.", to: "stage", needs: "stage" },
  { text: "You decided to move launch to Thursday.", to: "townHall" },
  { text: "Kenji's deck is due Friday. Want me to nudge him?", to: "kenji" },
  { text: "12 new people came in the front door.", to: "gate" },
  { text: "5 posts are waiting for your yes.", to: "agents", needs: "agents" },
  { text: "24 people are going to Saturday's meetup.", to: "market", needs: "market" },
];

/* ── Homepage journey town (`GooTownLive journey`) ──
 * Only what the brief lets the homepage say (jokuh-live `docs/gtm/landing-depth-brief.md` "Towns (where)", 2026-11-18):
 * "Build your town.", "Every room is a building." (Town Hall plus room kinds that really exist: Chat and Calls),
 * "Meet in your town, with a tap.", "Ask OO in Town Hall what you missed.", "Your town has a memory." No invites,
 * no shop, files, team side, owner brief or agents here. */

export const JOURNEY_TOWN: readonly TownBuildingKind[] = ["plaza", "townHall", "stage"];

export const JOURNEY_BUILDINGS: Partial<Record<TownBuildingKind, { plain: string; does: string; scene: TownScene }>> = {
  plaza: {
    plain: "Chat",
    does: "Chat with everyone in your town.",
    scene: { lines: [{ who: "malik", text: "Is the meetup still on Saturday?" }, { who: "kenji", text: "Yes! 6 PM." }] },
  },
  stage: {
    plain: "Calls",
    does: "Meet in your town, with a tap.",
    scene: { lines: [{ text: "Call in your town · 4 here", strong: true }, { who: "lyra", text: "Lyra joined with a tap" }], chips: ["Join"] },
  },
  townHall: {
    plain: "Town Hall",
    does: "Ask OO in Town Hall what you missed.",
    scene: { lines: [{ who: "maya", text: "What did I miss?" }, { who: "oo", text: "You moved the launch to Thursday. The meetup is Saturday at 6 PM." }] },
  },
};

/** The journey's three buildings spread across the wide island (no hedge: no team side shown here). */
export const JOURNEY_WIDE: TownLayout = {
  ...WIDE,
  lots: { ...WIDE.lots, plaza: { x: 300, y: 330 }, stage: { x: 800, y: 330 } },
  hedge: [],
};
export const JOURNEY_TALL: TownLayout = {
  ...TALL,
  h: 700,
  lots: { ...TALL.lots, townHall: { x: 200, y: 330 }, plaza: { x: 92, y: 480 }, stage: { x: 308, y: 480 } },
  island: [
    [200, 330, 182, 125],
    [200, 490, 182, 120],
  ],
  hedge: [],
  trees: [{ x: 40, y: 420 }, { x: 362, y: 420 }, { x: 200, y: 598 }],
  earth: { cx: 200, cy: 1150, r: 600 },
};
