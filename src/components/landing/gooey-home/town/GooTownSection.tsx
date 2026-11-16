import type { CSSProperties } from "react";
import { SquircleBox } from "../../../system";
import type { GooScheme } from "../goo-kit";
import GooTownLive from "./GooTownLive";

const STEPS = [
  { n: 1, accent: "#ff5fa2", title: "The front is for everyone", body: "Your community walks in the front door, hangs out in the Main Square, comes to events and buys tickets." },
  { n: 2, accent: "#00b8a9", title: "The back is just your team", body: "Behind the hedge: your team room, your files and your agents. Visitors never see it." },
  { n: 3, accent: "#2c81ff", title: "OO keeps you in the loop", body: "Each morning OO tells the owner what happened across town: calls, decisions, promises, new people. Only you, and the people you pick, see it." },
] as const;

const APPS = ["Team chat", "Community app", "Video calls", "Shared drive", "Event tickets", "Bots"] as const;

/**
 * **Purpose:** "Your community and your team. One town." for jokuh.com: a live, tappable goo town (`GooTownLive`)
 * over the Earth, then three plain steps and the apps it stands in for. Unlisted preview at `/concepts/town` until
 * towns ship to the public (landing depth brief).
 * **Copy rules:** grandma words, no dashes, OO is intelligence, never name another chat app.
 */
export function GooTownSection({ scheme }: { scheme: GooScheme }) {
  return (
    <section className="gts" aria-labelledby="gts-title">
      <div className="gh-intro">
        <div className="gts-eyebrow gh-slab gh-slab--pill">Towns</div>
        <h2 id="gts-title" className="gh-intro__title">
          Your community and your team. One town.
        </h2>
        <p className="gh-intro__body">
          Every building does one job. Walk in to talk, hop on a call, find a file or ask OO. Tap a building, tap a face,
          or build your own.
        </p>
      </div>

      <GooTownLive scheme={scheme} />

      <ol className="gts-steps">
        {STEPS.map((s) => (
          <li key={s.n} className="gts-step" style={{ "--gts-accent": s.accent } as CSSProperties}>
            <SquircleBox radius={28} fillClassName="gts-step__fill" rimClassName="gts-step__rim" style={{ height: "100%" }}>
              <span className="gts-step__n">{s.n}</span>
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </SquircleBox>
          </li>
        ))}
      </ol>

      <div className="gts-apps">
        <p className="gts-apps__title">Six apps your people juggle today. One town instead.</p>
        <ul className="gts-apps__row">
          {APPS.map((a) => (
            <li key={a}>{a}</li>
          ))}
          <li className="is-one">Your town</li>
        </ul>
      </div>
    </section>
  );
}
