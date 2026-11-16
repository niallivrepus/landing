import type { GooScheme } from "../goo-kit";
import GooTownLive from "./GooTownLive";

const SWAPS = [
  { was: "Channels", now: "Rooms you walk into" },
  { was: "Voice rooms and meeting links", now: "The Calls building" },
  { was: "The shared drive", now: "The Library" },
  { was: "Search and catch up", now: "Ask OO at Town Hall" },
  { was: "Bots", now: "Agents with desks who ask first" },
] as const;

/**
 * **Purpose:** "Build your town" section for jokuh.com: a live, tappable goo town (`GooTownLive`) that shows a team
 * chat rebuilt as a place. Unlisted preview at `/concepts/town` until towns ship to the public (landing depth brief).
 * **Copy rules:** plain words, no dashes, OO is intelligence, never name another chat app.
 */
export function GooTownSection({ scheme }: { scheme: GooScheme }) {
  return (
    <section className="gts" aria-labelledby="gts-title">
      <div className="gh-intro">
        <div className="gts-eyebrow gh-slab gh-slab--pill">Towns</div>
        <h2 id="gts-title" className="gh-intro__title">
          Your team chat, rebuilt as a town.
        </h2>
        <p className="gh-intro__body">
          Every building does one thing your team does every day. Walk in to talk, hop on a call, find a file or ask OO.
          Build yours below.
        </p>
      </div>
      <GooTownLive scheme={scheme} />
      <ul className="gts-swaps" aria-label="What moves into your town">
        {SWAPS.map((s) => (
          <li key={s.was} className="gh-slab">
            <span className="gts-swaps__was">{s.was}</span>
            <span className="gts-swaps__now">{s.now}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
