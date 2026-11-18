/**
 * **Purpose:** Demo people for the ID page (`ProfilePodsGrid`): who they are, which pods they show and how their pods
 * re-arrange in the homepage ID section (`GooIdProfile`). Demo data only. Photos are the landing's own demo art
 * (`public/day-story/`, and `public/day-story/cast/`, which holds smaller copies of the `public/story-art/` stories).
 * Wallet numbers are a demo wallet balance in dollars, never Batcoin.
 * Role badges are the app's real onboarding badges (`frontend/src/utils/profile-role.ts`).
 */

export type PodKey = "music" | "gallery" | "location" | "spine" | "bubble" | "page" | "blurbs" | "contact";
/** `s` = one bento slot, `v` = two slots tall, `h` = two slots wide (the phone ID: a full-width row). */
export type PodSize = "s" | "v" | "h";
export type RoleBadge = { label: string; fill: string; rim: string; ink: string };

export type IdPerson = {
  id: string;
  /** Short label for the person picker. */
  kind: string;
  name: string;
  portrait: string;
  /** Small round face (Blurbs pod). */
  face: string;
  role?: RoleBadge;
  /** Demo wallet balance (dollars, already formatted as the app's `compactWalletMoney`) and today's move in %. */
  wallet: { balance: string; change: number };
  network: [string, string, string, string, string, string];
  connections: number;
  music: { title: string; artist: string; cover: string };
  gallery: [string, string, string];
  place: string;
  bubble: { name: string; members: number };
  page: { title: string; text: string };
  blurb: string;
  /** Pod arrangements the section steps through (first = how the page opens). */
  steps: { order: PodKey[]; size?: Partial<Record<PodKey, PodSize>> }[];
};

const D = (n: string) => `/day-story/${n}.webp`;
const C = (n: string) => `/day-story/cast/${n}.webp`;

/** `frontend/src/utils/profile-role.ts` `PROFILE_ROLE_ENERGY`. */
const ROLE = {
  justMe: { label: "Just me", fill: "#00201f", rim: "#007a75", ink: "#17e8dc" },
  designer: { label: "Designer", fill: "#001534", rim: "#002f76", ink: "#0066ff" },
  developer: { label: "Developer", fill: "#240b00", rim: "#bc3800", ink: "#ff4d00" },
  engineer: { label: "Engineer", fill: "#032200", rim: "#0a8200", ink: "#30fa16" },
} satisfies Record<string, RoleBadge>;

/** The story's own ID (the 8:15 am beat): "You". */
export const STORY_YOU: IdPerson = {
  id: "you",
  kind: "Traveler",
  name: "You",
  portrait: D("you-portrait"),
  face: D("you"),
  wallet: { balance: "$1,284.20", change: 2.1 },
  network: [D("maya"), D("leo"), D("june"), D("kenji"), D("lyra"), D("malik")],
  connections: 8,
  music: { title: "Blue Hour", artist: "Loma", cover: D("music") },
  gallery: [D("mood-walk"), D("mood-coast"), D("gallery")],
  place: "Echo Park",
  bubble: { name: "Tulum crew", members: 3 },
  page: { title: "My page", text: "Trips, film photos and the coffee spots I keep going back to." },
  blurb: "Lake loop after a good day.",
  steps: [
    { order: ["music", "gallery", "location", "bubble", "page", "spine", "contact", "blurbs"] },
    { order: ["gallery", "music", "location", "page", "bubble", "spine", "blurbs"], size: { spine: "v" } },
    { order: ["spine", "location", "blurbs", "gallery", "music", "contact", "page"], size: { gallery: "h" } },
  ],
};

export const ID_CAST: IdPerson[] = [
  { ...STORY_YOU, name: "Nova Lin", role: ROLE.justMe },
  {
    id: "maren",
    kind: "Designer",
    name: "Maren Holt",
    portrait: C("maren-portrait"),
    face: C("maren-face"),
    role: ROLE.designer,
    wallet: { balance: "$3,940.55", change: 0.8 },
    network: [D("sloane"), D("june"), D("lyra"), D("maya"), D("rowan"), D("leo")],
    connections: 24,
    music: { title: "Slow Tide", artist: "Mira Sol", cover: D("mood-bungalow") },
    gallery: [C("maren-workspace"), C("maren-coast"), C("maren-bungalow")],
    place: "Tulum",
    bubble: { name: "Fittings", members: 12 },
    page: { title: "Made to measure", text: "Slow pieces, made for a small list of clients. Book a fitting." },
    blurb: "New linen just came in.",
    steps: [
      { order: ["gallery", "page", "location", "spine", "contact", "music", "bubble"], size: { gallery: "v" } },
      { order: ["spine", "gallery", "location", "page", "music", "contact"], size: { spine: "v", page: "h" } },
      { order: ["page", "music", "gallery", "bubble", "blurbs", "location", "spine", "contact"] },
    ],
  },
  {
    id: "theo",
    kind: "Founder",
    name: "Theo Reyes",
    portrait: C("theo-portrait"),
    face: C("theo-face"),
    role: ROLE.developer,
    wallet: { balance: "$12.4K", change: 4.6 },
    network: [D("kenji"), D("malik"), D("lekishon"), D("rowan"), D("sloane"), D("leo")],
    connections: 61,
    music: { title: "Night Shift", artist: "Arlo Vance", cover: D("music") },
    gallery: [C("theo-collab"), C("theo-focus"), D("mood-kitchen")],
    place: "SoMa",
    bubble: { name: "Team", members: 9 },
    page: { title: "What we ship", text: "A short note every Friday on what the team built this week." },
    blurb: "Shipped it. Pizza on me.",
    steps: [
      { order: ["page", "bubble", "spine", "contact", "location", "gallery", "music"], size: { spine: "h" } },
      { order: ["bubble", "spine", "page", "gallery", "contact", "music"], size: { bubble: "v", spine: "v" } },
      { order: ["spine", "page", "music", "bubble", "contact", "blurbs", "gallery", "location"] },
    ],
  },
  {
    id: "tomas",
    kind: "Farmer",
    name: "Tomás Aldaz",
    portrait: C("tomas-portrait"),
    face: C("tomas-face"),
    role: ROLE.engineer,
    wallet: { balance: "$2,118.07", change: -0.4 },
    network: [D("malik"), D("rowan"), D("kenji"), D("june"), D("lekishon"), D("maya")],
    connections: 37,
    music: { title: "Long Road", artist: "Dry Creek", cover: C("tomas-fields") },
    gallery: [C("tomas-farm"), C("tomas-silo"), C("tomas-fields")],
    place: "High Plains",
    bubble: { name: "Co-op", members: 48 },
    page: { title: "Field notes", text: "Soil, rain and yields, season by season, in one place." },
    blurb: "First rain in three weeks.",
    steps: [
      { order: ["location", "gallery", "bubble", "page", "spine", "music", "contact"], size: { location: "v" } },
      { order: ["gallery", "bubble", "location", "spine", "page", "contact"], size: { gallery: "h", bubble: "v" } },
      { order: ["bubble", "location", "page", "gallery", "spine", "blurbs", "music", "contact"] },
    ],
  },
  {
    id: "aaron",
    kind: "Therapist",
    name: "Aaron Liebowitz",
    portrait: C("aaron-portrait"),
    face: C("aaron-face"),
    wallet: { balance: "$860.12", change: 1.2 },
    network: [D("june"), D("lyra"), D("sloane"), D("maya"), D("kenji"), D("rowan")],
    connections: 15,
    music: { title: "Quiet Room", artist: "Ellis Ward", cover: C("aaron-lake") },
    gallery: [C("aaron-brownstones"), C("aaron-hudson"), C("aaron-lake")],
    place: "Upper West Side",
    bubble: { name: "Book club", members: 7 },
    page: { title: "My practice", text: "How I work, and how to book a first session." },
    blurb: "Morning walk by the reservoir.",
    steps: [
      { order: ["spine", "page", "location", "contact", "gallery", "music"], size: { spine: "v", page: "v" } },
      { order: ["page", "contact", "spine", "location", "gallery", "music", "bubble"], size: { page: "h" } },
      { order: ["contact", "spine", "gallery", "page", "location", "music", "blurbs", "bubble"] },
    ],
  },
];

/* ── Bento packing (`frontend/src/utils/profile-pod-bento-layout.ts`: 4 x 3 lattice, the ID pod over cols 1-2 /
   rows 0-1, eight companion slots L0-L2 · B0 B1 · R0-R2). The phone ID: two columns under the portrait. ── */

export type Box = [x: number, y: number, w: number, h: number];
const TILE = 146;
const GAP = 8;
const COL = [-112, 42, 196, 350];
const ROW = [100, 254, 408];
const WIDE_ANCHORS: [number, number][] = [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [3, 0], [3, 1], [3, 2]];
const N_COL = [14, 199];
const N_ROW = [392, 494, 596];
const N_W = 177;
const N_H = 96;

/** Pure: each pod's box in stage units for one arrangement (`null` = no room on this layout, the pod steps out). */
export function packPods(step: IdPerson["steps"][number], wide: boolean): Map<PodKey, Box | null> {
  const out = new Map<PodKey, Box | null>();
  const used = new Set<string>();
  const free = (c: number, r: number) => {
    if (wide) return WIDE_ANCHORS.some(([a, b]) => a === c && b === r) && !used.has(`${c},${r}`);
    return c >= 0 && c < 2 && r >= 0 && r < 3 && !used.has(`${c},${r}`);
  };
  const cells = (c: number, r: number, s: PodSize): [number, number][] =>
    s === "v" ? [[c, r], [c, r + 1]] : s === "h" ? [[c, r], [c + 1, r]] : [[c, r]];
  const anchors: [number, number][] = wide ? WIDE_ANCHORS : [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]];
  for (const key of step.order) {
    const want = step.size?.[key] ?? "s";
    let placed: Box | null = null;
    for (const size of want === "s" ? (["s"] as PodSize[]) : [want, "s" as PodSize]) {
      const at = anchors.find(([c, r]) => cells(c, r, size).every(([a, b]) => free(a, b)));
      if (!at) continue;
      const [c, r] = at;
      for (const [a, b] of cells(c, r, size)) used.add(`${a},${b}`);
      const cs = size === "h" ? 2 : 1;
      const rs = size === "v" ? 2 : 1;
      placed = wide
        ? [COL[c]!, ROW[r]!, cs * TILE + (cs - 1) * GAP, rs * TILE + (rs - 1) * GAP]
        : [N_COL[c]!, N_ROW[r]!, cs * N_W + (cs - 1) * 8, rs * N_H + (rs - 1) * 6];
      break;
    }
    out.set(key, placed);
  }
  return out;
}
