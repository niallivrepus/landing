import type { JourneyThread } from "./gooey-home-content";

/**
 * **Purpose:** The thread between homepage sections: a thin goo cord down the middle of the page, and on it one
 * centered pill with your face (and whoever you are with), the time and one line that hands the day to the next
 * section. Static CSS; it only squishes in with the page's scroll reveal (Reduce Motion: shown at once).
 * **Connects to:** `JOURNEY` in `gooey-home-content.ts`, `.gh-thread` in `styles/gooey-home.css`.
 */
export function GooJourneyThread({ thread }: { thread: JourneyThread }) {
  return (
    <div className="gh-thread" role="presentation">
      <span className="gh-thread__cord" aria-hidden />
      <p className="gh-thread__pill gh-slab gh-slab--pill gh-reveal gh-reveal--squish">
        <span className="gh-thread__faces" aria-hidden>
          <img src="/day-story/you.webp" alt="" width={28} height={28} loading="lazy" decoding="async" />
          {thread.with ? <img src={`/day-story/${thread.with}.webp`} alt="" width={28} height={28} loading="lazy" decoding="async" /> : null}
        </span>
        <span className="gh-thread__time">{thread.time}</span>
        <span className="gh-thread__line">{thread.line}</span>
      </p>
      <span className="gh-thread__cord" aria-hidden />
    </div>
  );
}
