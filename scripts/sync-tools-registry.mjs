#!/usr/bin/env node
/**
 * **Purpose:** Copy the Jokuh Tools registry (tools, formats, where each runs, limits, SEO pages) from the
 * jokuh-live monorepo into this repo so `/tools` pages build without the other checkout.
 * **Source of truth:** jokuh-live `shared/jokuh-tools-registry.json` (plan: `docs/jokuh-tools-plan.md`).
 * **Output:** `src/data/tools-registry.json` (committed; Railway builds use the committed copy).
 *
 * Source lookup (first hit wins):
 *   1. `JOKUH_TOOLS_REGISTRY` — explicit path to the JSON file
 *   2. `JOKUH_LIVE_DIR` — path to a jokuh-live checkout (`<dir>/shared/jokuh-tools-registry.json`)
 *   3. `../jokuh-live/shared/…` next to this repo, then `~/jokuh-live/shared/…`
 * When none exists (CI, Railway) the committed copy is kept and the script exits 0.
 *
 * Usage: `pnpm sync:tools` (also runs at the start of `build:landing`). `--check` exits 1 when the copy is stale.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const target = resolve(root, "src/data/tools-registry.json");
const rel = "shared/jokuh-tools-registry.json";
const checkOnly = process.argv.includes("--check");

const candidates = [
  process.env.JOKUH_TOOLS_REGISTRY,
  process.env.JOKUH_LIVE_DIR && resolve(process.env.JOKUH_LIVE_DIR, rel),
  resolve(root, "..", "jokuh-live", rel),
  resolve(homedir(), "jokuh-live", rel),
].filter(Boolean);

const source = candidates.find((p) => existsSync(p));
if (!source) {
  console.log("[sync-tools] jokuh-live registry not found; keeping committed src/data/tools-registry.json");
  process.exit(0);
}

const raw = readFileSync(source, "utf8");
let parsed;
try {
  parsed = JSON.parse(raw);
} catch (error) {
  console.error(`[sync-tools] ${source} is not valid JSON: ${error.message}`);
  process.exit(1);
}
if (!Array.isArray(parsed.tools) || !parsed.limits) {
  console.error(`[sync-tools] ${source} has no tools/limits; refusing to overwrite the committed copy`);
  process.exit(1);
}

const next = `${JSON.stringify(parsed, null, 2)}\n`;
const current = existsSync(target) ? readFileSync(target, "utf8") : "";
if (current === next) {
  console.log(`[sync-tools] up to date (${parsed.tools.length} tools) from ${source}`);
  process.exit(0);
}
if (checkOnly) {
  console.error(`[sync-tools] src/data/tools-registry.json is stale vs ${source}; run pnpm sync:tools`);
  process.exit(1);
}
writeFileSync(target, next);
console.log(`[sync-tools] wrote src/data/tools-registry.json (${parsed.tools.length} tools) from ${source}`);
