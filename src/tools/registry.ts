/**
 * **Purpose:** Typed view of the Jokuh Tools registry for jokuh.com/tools: tool definitions, the SEO page list,
 * accepted file types, and where each conversion runs on the web (in the browser vs the `tool-jobs` server API).
 * **Source of truth:** jokuh-live `shared/jokuh-tools-registry.json`, copied to `src/data/tools-registry.json` by
 * `scripts/sync-tools-registry.mjs`. Never edit the JSON here by hand.
 * **Connects to:** `content.ts` (page copy), `seo.ts` (JSON-LD), `ToolRunner.tsx`, `scripts/prerender-tools.tsx`.
 * Pure data: no DOM, no React, so the build-time prerender can import it.
 */
import raw from "../data/tools-registry.json";

export type ToolOption = {
  id: string;
  type: "choice" | "time" | "pages";
  values?: string[];
  default: string;
};

export type ToolRunTarget = {
  device?: string[];
  server?: string[];
  /** Input types the browser can't decode for this tool; those files go to the server. */
  server_inputs?: string[];
};

export type ToolSeoEntry = { slug: string; from: string; to: string; title: string };

export type ToolDef = {
  id: string;
  title: string;
  category: string;
  kind: "file" | "url" | "text";
  accepts: string[];
  outputs: string[];
  default_output: string;
  multi: boolean;
  min_files?: number;
  options: ToolOption[];
  run: { web?: ToolRunTarget; apple?: ToolRunTarget; android?: ToolRunTarget };
  phrases: string[];
  seo?: ToolSeoEntry[];
  converter?: boolean;
  input_pattern?: string;
};

export type ToolsLimits = {
  anon_server_mb: number;
  user_server_mb: number;
  anon_jobs_per_hour: number;
  user_jobs_per_hour: number;
  device_max_mb: number;
  job_ttl_minutes: number;
  unzip_max_out_mb: number;
  unzip_max_entries: number;
  unzip_max_ratio: number;
};

export type ToolsRegistry = {
  version: number;
  limits: ToolsLimits;
  type_groups: Record<string, string[]>;
  blocked_download_hosts: string[];
  tools: ToolDef[];
};

export const TOOLS_REGISTRY = raw as unknown as ToolsRegistry;
export const TOOL_LIMITS = TOOLS_REGISTRY.limits;

/** One public page: `/tools/<slug>`. */
export type ToolPage = ToolSeoEntry & { tool: ToolDef };

export const TOOL_PAGES: ToolPage[] = TOOLS_REGISTRY.tools.flatMap((tool) =>
  (tool.seo ?? []).map((entry) => ({ ...entry, tool })),
);

const PAGES_BY_SLUG = new Map(TOOL_PAGES.map((page) => [page.slug, page]));

export function toolPageBySlug(slug: string | undefined): ToolPage | undefined {
  return slug ? PAGES_BY_SLUG.get(slug) : undefined;
}

export function toolPath(slug: string): string {
  return `/tools/${slug}`;
}

export const TOOL_CATEGORIES: { id: string; label: string; blurb: string }[] = [
  { id: "media", label: "Video and audio", blurb: "Convert, compress and trim video and audio." },
  { id: "image", label: "Images", blurb: "Convert, compress and resize photos." },
  { id: "pdf", label: "PDF", blurb: "Merge, split, convert and compress PDFs." },
  { id: "data", label: "Spreadsheets and data", blurb: "CSV, Excel and JSON." },
  { id: "files", label: "Files", blurb: "Zip and unzip." },
  { id: "utility", label: "Utilities", blurb: "QR codes, passwords, hashes and more." },
];

export function categoryLabel(id: string): string {
  return TOOL_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

/** Display name for a format id (`mp3` → `MP3`, `webp` → `WebP`, `xlsx` → `Excel`). */
export function formatLabel(format: string): string {
  const special: Record<string, string> = {
    webp: "WebP",
    webm: "WebM",
    xlsx: "Excel",
    xls: "Excel",
    docx: "Word",
    pptx: "PowerPoint",
    heic: "HEIC",
    jpeg: "JPG",
    txt: "Text",
    text: "text",
    same: "same format",
    files: "files",
    file: "file",
    image: "image",
    video: "video",
    none: "",
  };
  return special[format] ?? format.toUpperCase();
}

/** Expands `@video`-style groups into concrete extensions. `*`, `text`, `none`, `url` pass through. */
export function expandAccepts(accepts: string[]): string[] {
  const out = new Set<string>();
  for (const entry of accepts) {
    if (entry.startsWith("@")) {
      for (const ext of TOOLS_REGISTRY.type_groups[entry.slice(1)] ?? []) out.add(ext);
    } else {
      out.add(entry);
    }
  }
  return [...out];
}

/** Concrete file extensions this tool takes, or `null` when it takes any file (`*`). */
export function acceptedExtensions(tool: ToolDef): string[] | null {
  const all = expandAccepts(tool.accepts).filter((e) => e !== "text" && e !== "none" && e !== "url");
  if (all.includes("*")) return null;
  return all;
}

export function toolTakesFiles(tool: ToolDef): boolean {
  if (tool.kind === "file") return true;
  return tool.accepts.some((a) => a !== "text" && a !== "none" && a !== "url");
}

/** Lowercased extension of a file name (`clip.MOV` → `mov`, `jpeg` normalised to `jpg`). */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf(".");
  const ext = dot >= 0 ? name.slice(dot + 1).toLowerCase() : "";
  if (ext === "jpeg") return "jpg";
  if (ext === "heif") return "heic";
  return ext;
}

export type WebRunMode = "device" | "server";

function listCovers(list: string[] | undefined, format: string): boolean {
  return !!list && (list.includes("*") || list.includes(format));
}

/**
 * Where a conversion runs on the web for one output format and (optionally) one input type.
 * Device wins when the registry lists the output under `web.device` and the input is not a `server_inputs`
 * type (HEIC, AVIF, TIFF for images); otherwise the server when it covers the output (or the input needs it).
 * `null` = not offered on the web.
 */
export function webRunMode(tool: ToolDef, output: string, inputExt?: string): WebRunMode | null {
  const web = tool.run.web;
  if (!web) return null;
  const needsServerInput = !!inputExt && !!web.server_inputs?.some((t) => fileExtension(`x.${t}`) === inputExt);
  if (!needsServerInput && listCovers(web.device, output)) return "device";
  if (listCovers(web.server, output)) return "server";
  if (needsServerInput && (web.server || web.server_inputs)) return "server";
  return null;
}

/** Run mode for a page as a whole: what its `from` → `to` uses (generic `from` like `image` checks the output only). */
export function pageRunMode(page: ToolPage): WebRunMode {
  const concreteFrom = page.from in TOOLS_REGISTRY.type_groups ? undefined : fileExtension(`x.${page.from}`);
  return webRunMode(page.tool, page.to, concreteFrom) ?? "server";
}

export const PRIVACY_LINE =
  "Files are processed on your device when possible. Server jobs are deleted within one hour, never logged, never used to train anything.";

/** Byte count as `1.2 MB`. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit += 1;
  }
  return `${value >= 100 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`;
}

/** MIME for an output/input extension (download blobs, server `files[].mime`). */
export function mimeForExtension(ext: string): string {
  const map: Record<string, string> = {
    jpg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
    gif: "image/gif",
    heic: "image/heic",
    avif: "image/avif",
    bmp: "image/bmp",
    tiff: "image/tiff",
    pdf: "application/pdf",
    mp3: "audio/mpeg",
    m4a: "audio/mp4",
    aac: "audio/aac",
    wav: "audio/wav",
    flac: "audio/flac",
    ogg: "audio/ogg",
    opus: "audio/opus",
    mp4: "video/mp4",
    m4v: "video/mp4",
    mov: "video/quicktime",
    webm: "video/webm",
    mkv: "video/x-matroska",
    avi: "video/x-msvideo",
    zip: "application/zip",
    csv: "text/csv",
    tsv: "text/tab-separated-values",
    json: "application/json",
    txt: "text/plain",
    svg: "image/svg+xml",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    xls: "application/vnd.ms-excel",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    doc: "application/msword",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ppt: "application/vnd.ms-powerpoint",
    odt: "application/vnd.oasis.opendocument.text",
    odp: "application/vnd.oasis.opendocument.presentation",
    ods: "application/vnd.oasis.opendocument.spreadsheet",
    rtf: "application/rtf",
  };
  return map[ext] ?? "application/octet-stream";
}
