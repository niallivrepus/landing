/**
 * **Purpose:** Routes for jokuh.com/tools (`/tools` grid, `/tools/:slug` tool pages) inside the normal marketing
 * chrome (`TertiaryPageChrome`: top bar + mega footer). Keeps <title>, description, canonical and OG tags in sync
 * on client-side navigation; the first load already has them from the prerendered HTML.
 * **Connects to:** `App.tsx` (routes, preloaded via `tools-route-loader.ts`), `src/tools/*`,
 * `scripts/prerender-tools.tsx` (static HTML for crawlers), `server/static-middleware.ts` (serves it).
 */
import { useParams } from "react-router-dom";
import { TertiaryPageChrome } from "../components/system";
import "../styles/tools.css";
import { TOOLS_INDEX_COPY, toolPageCopy } from "../tools/content";
import { toolPageBySlug, toolPath } from "../tools/registry";
import { TOOLS_PATH } from "../tools/seo";
import { useToolsHead } from "../tools/use-tools-head";
import { ToolPageBody } from "../tools/ui/ToolPageBody";
import { ToolsIndexBody } from "../tools/ui/ToolsIndexBody";
import { NotFoundPage } from "./NotFoundPage";

export function ToolsIndexPage() {
  useToolsHead(TOOLS_INDEX_COPY.metaTitle, TOOLS_INDEX_COPY.description, TOOLS_PATH);
  return (
    <TertiaryPageChrome>
      <ToolsIndexBody />
    </TertiaryPageChrome>
  );
}

function ToolDetail({ slug }: { slug: string }) {
  const page = toolPageBySlug(slug)!;
  const copy = toolPageCopy(page);
  useToolsHead(copy.metaTitle, copy.description, toolPath(page.slug));
  return (
    <TertiaryPageChrome>
      {/* key: a fresh tool state per page when navigating between related tools */}
      <ToolPageBody key={page.slug} page={page} />
    </TertiaryPageChrome>
  );
}

export function ToolDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  if (!slug || !toolPageBySlug(slug)) return <NotFoundPage />;
  return <ToolDetail slug={slug} />;
}
