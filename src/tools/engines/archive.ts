/**
 * **Purpose:** ZIP and unzip in the browser with fflate. Unzip enforces the registry caps (entries, unpacked
 * bytes, expansion ratio) before inflating anything, then re-checks the real sizes.
 * **Connects to:** `device-jobs.ts` (zip results of multi-file jobs too), registry `limits.unzip_*`.
 */
import { unzip, zip, type AsyncZippable, type Unzipped } from "fflate";
import { TOOL_LIMITS } from "../registry";
import { ToolError } from "./errors";

/** Already-compressed formats are stored, not deflated again (faster, same size). */
const STORE_EXT = /\.(jpe?g|png|webp|gif|heic|avif|mp4|mov|m4v|webm|mkv|mp3|m4a|aac|ogg|opus|flac|zip|gz|7z|rar|pdf|docx|xlsx|pptx)$/i;

/** Unique path for each entry (`a.jpg`, `a (2).jpg`). */
function uniqueName(name: string, taken: Set<string>): string {
  let candidate = name;
  let n = 2;
  const dot = name.lastIndexOf(".");
  while (taken.has(candidate)) {
    candidate = dot > 0 ? `${name.slice(0, dot)} (${n})${name.slice(dot)}` : `${name} (${n})`;
    n += 1;
  }
  taken.add(candidate);
  return candidate;
}

export async function zipBlobs(entries: { name: string; blob: Blob }[]): Promise<Blob> {
  const taken = new Set<string>();
  const input: AsyncZippable = {};
  for (const entry of entries) {
    const data = new Uint8Array(await entry.blob.arrayBuffer());
    input[uniqueName(entry.name, taken)] = [data, { level: STORE_EXT.test(entry.name) ? 0 : 6 }];
  }
  const bytes = await new Promise<Uint8Array>((resolve, reject) => {
    zip(input, (error, data) => (error ? reject(new ToolError("Couldn't build the ZIP file. Try fewer or smaller files.")) : resolve(data)));
  });
  return new Blob([bytes as BlobPart], { type: "application/zip" });
}

export type UnzippedFile = { name: string; path: string; blob: Blob };

export async function unzipFile(file: File): Promise<UnzippedFile[]> {
  const data = new Uint8Array(await file.arrayBuffer());
  const maxOut = TOOL_LIMITS.unzip_max_out_mb * 1024 * 1024;
  let entries = 0;
  let declared = 0;
  let refused: string | null = null;
  const files = await new Promise<Unzipped>((resolve, reject) => {
    try {
      unzip(
        data,
        {
          filter(info) {
            if (info.name.endsWith("/")) return false;
            entries += 1;
            declared += info.originalSize;
            if (entries > TOOL_LIMITS.unzip_max_entries) refused = `This ZIP has more than ${TOOL_LIMITS.unzip_max_entries.toLocaleString("en-US")} files, which is over the limit.`;
            else if (declared > maxOut) refused = `This ZIP unpacks to more than ${Math.round(TOOL_LIMITS.unzip_max_out_mb / 1024)} GB, which is over the limit.`;
            else if (declared > data.length * TOOL_LIMITS.unzip_max_ratio && declared > 10 * 1024 * 1024) {
              refused = `This ZIP expands more than ${TOOL_LIMITS.unzip_max_ratio}×, so it was refused to protect your device.`;
            }
            return refused === null;
          },
        },
        (error, out) => {
          if (refused) reject(new ToolError(refused));
          else if (error) reject(new ToolError(/encrypt|password/i.test(error.message) ? "Password-protected ZIPs aren't supported." : "This doesn't look like a valid ZIP file."));
          else resolve(out);
        },
      );
    } catch {
      reject(new ToolError("This doesn't look like a valid ZIP file."));
    }
  });
  if (refused) throw new ToolError(refused);
  let total = 0;
  const out: UnzippedFile[] = [];
  for (const [path, bytes] of Object.entries(files)) {
    total += bytes.length;
    if (total > maxOut) throw new ToolError(`This ZIP unpacks to more than ${Math.round(TOOL_LIMITS.unzip_max_out_mb / 1024)} GB, which is over the limit.`);
    // Hide macOS resource forks; keep only the base name for the download attribute.
    if (path.startsWith("__MACOSX/") || path.split("/").pop() === ".DS_Store") continue;
    const name = path.split("/").pop() || "file";
    out.push({ name, path, blob: new Blob([bytes as BlobPart]) });
  }
  if (!out.length) throw new ToolError("This ZIP is empty.");
  return out.sort((a, b) => a.path.localeCompare(b.path));
}
