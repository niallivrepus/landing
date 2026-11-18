/**
 * **Purpose:** The app for directly loaded jokuh.com/tools pages: light chrome + the tools index or one tool page.
 * Rendered to HTML at build time (`scripts/prerender-tools.ts`, with `StaticRouter`) and hydrated in the browser by
 * `entry.tsx` (with `BrowserRouter`), so the painted page is kept and becomes interactive without the full
 * marketing bundle. Links to /tools pages navigate in place; any other path is a normal page load into the SPA.
 * **Connects to:** `ToolsChrome.tsx`, `ToolPageBody.tsx`, `ToolsIndexBody.tsx`, `use-tools-head.ts`.
 * Parity with the in-SPA routes: `pages/ToolsPages.tsx` (same bodies inside `TertiaryPageChrome`).
 */
import { useEffect, useRef } from "react";
import { Route, Routes, useLocation, useParams } from "react-router-dom";
import { TOOLS_INDEX_COPY, toolPageCopy } from "../content";
import { toolPageBySlug, toolPath } from "../registry";
import { TOOLS_PATH } from "../seo";
import { useToolsHead } from "../use-tools-head";
import { ToolPageBody } from "./ToolPageBody";
import { ToolsChrome } from "./ToolsChrome";
import { ToolsIndexBody } from "./ToolsIndexBody";

/** Leaves the tools app: a real page load for every non-tools path (the SPA or the server takes it from there). */
function HardNavigate() {
  const location = useLocation();
  useEffect(() => {
    window.location.replace(`${location.pathname}${location.search}${location.hash}`);
  }, [location]);
  return null;
}

function ScrollToTopOnNavigate() {
  const { pathname } = useLocation();
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function IndexRoute() {
  useToolsHead(TOOLS_INDEX_COPY.metaTitle, TOOLS_INDEX_COPY.description, TOOLS_PATH);
  return (
    <ToolsChrome>
      <ToolsIndexBody />
    </ToolsChrome>
  );
}

function DetailRoute() {
  const { slug } = useParams<{ slug: string }>();
  const page = toolPageBySlug(slug);
  if (!page) return <HardNavigate />;
  return <Detail key={page.slug} slug={page.slug} />;
}

function Detail({ slug }: { slug: string }) {
  const page = toolPageBySlug(slug)!;
  const copy = toolPageCopy(page);
  useToolsHead(copy.metaTitle, copy.description, toolPath(page.slug));
  return (
    <ToolsChrome>
      <ToolPageBody page={page} />
    </ToolsChrome>
  );
}

export function ToolsStandaloneApp() {
  return (
    <>
      <ScrollToTopOnNavigate />
      <Routes>
        <Route path="/tools" element={<IndexRoute />} />
        <Route path="/tools/:slug" element={<DetailRoute />} />
        <Route path="*" element={<HardNavigate />} />
      </Routes>
    </>
  );
}
