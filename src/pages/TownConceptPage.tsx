/**
 * **Purpose:** Unlisted `/concepts/town` preview of the "Build your town" homepage section. Not linked from nav,
 * search or the sitemap; noindex while mounted. Moves onto the homepage once towns ship to the public.
 * **Connects to:** `components/landing/gooey-home/town/GooTownSection.tsx`, route in `App.tsx`.
 */
import { useTheme } from "@jokuh/gooey";
import { useEffect } from "react";
import { GooTownSection } from "../components/landing/gooey-home/town/GooTownSection";
import { MarketingPageFrame } from "../components/system";
import "../styles/gooey-home.css";

export function TownConceptPage() {
  const { resolvedTheme } = useTheme();
  const scheme = resolvedTheme === "light" ? "light" : "dark";
  useEffect(() => {
    const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement("meta");
    robots.name = "robots";
    const previous = robots.content;
    robots.content = "noindex,nofollow";
    if (!robots.parentElement) document.head.appendChild(robots);
    return () => {
      robots.content = previous;
    };
  }, []);
  return (
    <MarketingPageFrame theme={scheme} footer={null}>
      <div className="gh" data-scheme={scheme}>
        <GooTownSection scheme={scheme} />
      </div>
    </MarketingPageFrame>
  );
}
