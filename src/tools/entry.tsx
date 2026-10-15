/**
 * **Purpose:** Slim browser entry for directly loaded jokuh.com/tools pages. The prerendered HTML already shows the
 * whole page (styles inlined); this hydrates it so the tool works, loading only React, the router and the tools
 * code instead of the full marketing bundle. Engines (pdf-lib, pdf.js, fflate, …) load on demand per job.
 * **Connects to:** `ui/ToolsStandaloneApp.tsx`; built as its own Rollup input in `vite.config.ts`; wired into each
 * page by `scripts/prerender-tools.ts` (replaces the SPA entry script).
 */
import { StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ToolsStandaloneApp } from "./ui/ToolsStandaloneApp";

const container = document.getElementById("root");
if (container) {
  hydrateRoot(
    container,
    <StrictMode>
      <BrowserRouter>
        <ToolsStandaloneApp />
      </BrowserRouter>
    </StrictMode>,
  );
}
