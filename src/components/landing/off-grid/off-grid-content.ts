/**
 * **Purpose:** Copy for the `/off-grid` page ("Off the grid"), approved as a section by Sean (Founder & CEO) on
 * 2026-11-18. DRAFT: publish only once a public build (TestFlight or App Store) carries off-grid.
 * **Claims (jokuh-live `docs/gtm/landing-depth-brief.md` "Off the grid"; only what was tested on device):** text,
 * photos and voice notes between nearby Jokuh phones with no internet; voice and video calls with no internet; Talk
 * live; SOS to people nearby (never promise it reaches anyone); messages catch up online with no duplicates; People
 * nearby (first name and photo offline, friends only online, Hide me); works with bitchat (its users see you as
 * yourname.jokuh.com).
 * **Never claim:** receiving with the app closed, SOS on a locked phone, distance, direction or precise finding, any
 * range number, offline Batcoin, Add on People nearby making a connection, towns or friends as an offline feature.
 * **Words:** "mesh", "decentralized" and "sovereign" only on this page and always next to "no internet, no towers,
 * no server". bitchat (Sean, 2026-11-18): "Works with bitchat" and that you can message each other both ways; never a
 * partnership or endorsement, no logo, no "built on" credit line.
 * No em or en dashes. No other chat app names. Phrases match the GTM launch drafts where they say the same thing.
 * **Screens:** the hero radar is a port of the app's own People nearby radar (`GooOffGridRadar.tsx`) on demo people.
 * No other app screens until device captures exist (`OFF_GRID_TODO_CAPTURES`). Never draw a stand-in call or SOS screen.
 */

export type OffGridIcon = "call" | "sos" | "radar" | "catchup" | "message" | "live";

export type OffGridItem = {
  icon: OffGridIcon;
  title: string;
  body: string;
};

export const OFF_GRID_COPY = {
  documentTitle: "How to message without internet | Jokuh",
  eyebrow: "Off the grid",
  headline: "No signal? Keep talking.",
  lede: "Message and call the Jokuh phones around you. No internet, no towers, no server.",
  radarCaption: "People nearby in Jokuh's Gooey design, animated with demo people.",
  meshTitle: "Your phones talk to each other directly.",
  meshBody: "No internet, no towers, no server. Just Jokuh phones near each other.",
  bitchatTitle: "Works with bitchat.",
  bitchatBody: "Message people on bitchat, and they can message you back. They see you as yourname.jokuh.com.",
  fine: "Works between phones close to each other, best with Jokuh open. Off the grid covers messages, calls, Talk live, SOS and People nearby. The rest of Jokuh needs the internet.",
  finalTitle: "Ready when the signal isn't.",
} as const;

/** What Jokuh adds, in the order the brief asks for: calls, SOS, the radar, catching up online. */
export const OFF_GRID_LEAD: OffGridItem[] = [
  {
    icon: "call",
    title: "Voice and video calls.",
    body: "Call the person next to you with no signal. Just two phones near each other.",
  },
  {
    icon: "sos",
    title: "SOS to people nearby.",
    body: "Ask everyone near you for help, even with no signal. Only people close by can get it, and it does not call emergency services.",
  },
  {
    icon: "radar",
    title: "People nearby.",
    body: "See who's around you right now. Offline it shows only a first name and photo. Online, only your friends see you. Hide me takes you off it in one tap.",
  },
  {
    icon: "catchup",
    title: "Catches up on its own.",
    body: "When you get signal back, your messages catch up on their own. No duplicates.",
  },
];

export const OFF_GRID_MORE: OffGridItem[] = [
  {
    icon: "message",
    title: "Text, photos and voice notes.",
    body: "Message the people around you with no internet.",
  },
  {
    icon: "live",
    title: "Talk live, like a walkie-talkie.",
    body: "They hear you while you talk.",
  },
];

/** TODO-capture: real device recordings wanted before any visual goes on this page (Gooey Dark + Light). */
export const OFF_GRID_TODO_CAPTURES = [
  "iOS: People nearby with no internet (first names and photos, Hide me), on demo accounts.",
  "iOS: a voice or video call between two phones in airplane mode.",
  "iOS: an SOS card as the person nearby sees it.",
  "iOS: a chat catching up after signal comes back.",
] as const;

/** The homepage "Off the grid" section (`GooeyHome` `OffGridSection`): same claims, shorter. */
export const OFF_GRID_HOME = {
  eyebrow: "Off the grid",
  title: "No signal? Keep talking.",
  body: "Message and call the Jokuh phones around you. No internet, no towers, no server.",
  bitchat: "Works with bitchat. Message people on bitchat, and they can message you back.",
  link: { href: "/off-grid", label: "See how it works" },
} as const;

/**
 * The claim pills under the radar (`OffGridRadarStage`), one per moment the radar shows. The pill for what is
 * happening lights up; under Reduce Motion they sit as one still row. Same claims as above, said short.
 */
export const OFF_GRID_BEAT_PILLS: { id: "nearby" | "message" | "bitchat" | "call" | "sos"; label: string }[] = [
  { id: "nearby", label: "People nearby" },
  { id: "message", label: "Message with no internet" },
  { id: "call", label: "Call with no signal" },
  { id: "sos", label: "SOS to people nearby" },
  { id: "bitchat", label: "Works with bitchat" },
];
