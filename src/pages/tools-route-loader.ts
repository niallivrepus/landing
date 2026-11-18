/**
 * **Purpose:** Lazy route components for jokuh.com/tools that render synchronously once their chunk is loaded.
 * `bootstrap-landing.tsx` awaits `loadToolsRoute()` before the first render on /tools URLs, so React swaps the
 * prerendered HTML straight for the live page instead of flashing the Suspense fallback.
 * **Connects to:** `App.tsx`, `pages/ToolsPages.tsx`.
 */
import { lazy, type ComponentType } from "react";

type ToolsModule = typeof import("./ToolsPages");

let loaded: ToolsModule | null = null;
let pending: Promise<ToolsModule> | null = null;

export function loadToolsRoute(): Promise<ToolsModule> {
  pending ??= import("./ToolsPages").then((mod) => {
    loaded = mod;
    return mod;
  });
  return pending;
}

export function isToolsPath(pathname: string): boolean {
  return pathname === "/tools" || pathname.startsWith("/tools/");
}

/**
 * `React.lazy` resolves in the same render when the factory returns an already-settled thenable,
 * so a preloaded chunk never shows the fallback.
 */
export function lazyToolsExport(name: "ToolsIndexPage" | "ToolDetailPage") {
  return lazy<ComponentType>(() => {
    if (loaded) {
      const mod = { default: loaded[name] };
      return { then: (resolve: (value: typeof mod) => void) => resolve(mod) } as unknown as Promise<typeof mod>;
    }
    return loadToolsRoute().then((m) => ({ default: m[name] }));
  });
}
