import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { newsHtml, eventsHtml } from "../data/journal";
import { canonicalPath, resolveRouteMeta } from "../data/route-meta";
import { useDocumentTitle } from "../hooks/useDocumentTitle";
import "../styles/journal.css";

export function JournalPage() {
  const { pathname } = useLocation();
  const news = canonicalPath(pathname) === "/news";
  const ref = useRef<HTMLElement>(null);
  useDocumentTitle(resolveRouteMeta(pathname).title);
  useEffect(() => {
    if (!news || !ref.current) return;
    const root = ref.current;
    const cue = new Audio("/insight-media/night-eyes.mp3");
    const rows = Array.from(root.querySelectorAll("details"));
    const input = root.querySelector("input")!;
    const tabs = root.querySelectorAll<HTMLButtonElement>(".tools button");
    const filter = () => {
      const kind = root.querySelector('[aria-pressed=true]')?.textContent;
      const q = input.value.trim().toLowerCase();
      for (const row of rows) {
        row.hidden = (kind !== "All" && row.dataset.kind !== kind) || !row.textContent?.toLowerCase().includes(q);
      }
      root.querySelector<HTMLElement>('[role=status]')!.hidden = rows.some(r => !r.hidden);
    };
    const controller = new AbortController();
    const options = { signal: controller.signal };
    cue.play().catch(() => {
      if (!controller.signal.aborted) {
        document.addEventListener("click", () => { void cue.play().catch(() => {}); },
          { once: true, signal: controller.signal });
      }
    });
    input.addEventListener("input", filter, options);
    tabs.forEach(tab => tab.addEventListener("click", () => {
      tabs.forEach(b => b.setAttribute("aria-pressed", String(b === tab)));
      filter();
    }, options));
    for (const row of rows) {
      const summary = row.querySelector("summary")!;
      summary.addEventListener("click", event => {
        event.preventDefault();
        const top = summary.getBoundingClientRect().top;
        const opening = !row.open;
        for (const other of rows) other.open = opening && other === row;
        window.scrollBy({ top: summary.getBoundingClientRect().top - top, behavior: "instant" });
        if (opening && (top < 0 || summary.getBoundingClientRect().bottom > innerHeight * .64)) {
          row.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
        }
      }, options);
      row.querySelector("button")!.addEventListener("click", () => {
        row.open = false;
        summary.focus({ preventScroll: true });
        row.scrollIntoView({ block: "start" });
      }, options);
    }
    if (location.hash === "#stories") root.querySelector("#stories")?.scrollIntoView();
    return () => { controller.abort(); cue.pause(); };
  }, [news]);
  return <main ref={ref} dangerouslySetInnerHTML={{ __html: news ? newsHtml : eventsHtml }} />;
}
