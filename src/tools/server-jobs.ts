/**
 * **Purpose:** Anonymous client for the public `tool-jobs` edge function (jokuh-live `docs/jokuh-tools-plan.md`,
 * "Edge function tool-jobs"): create → PUT each file to its signed upload URL → start → poll status → download.
 * **Contract:** POST `{SUPABASE_URL}/functions/v1/tool-jobs` with `{ action, ... }`:
 *   - `create {tool, to, options, files:[{name, bytes, mime}]}` → `{job_id, job_token, uploads:[{name, url}], expires_at}`
 *   - `start {job_id, job_token}`
 *   - `status {job_id, job_token}` → `{status: created|running|done|failed|expired, progress, stage, output?, error?}`
 *   Polls every 1 s, backing off to 3 s. Anon limits (registry `limits`): 50 MB per file, 10 jobs an hour.
 * Only the publishable key is sent (`apikey`), never an `Authorization` header: the function validates a JWT
 * only when one is present. Same public URL/key fallback as `lib/landing-oo-chat-client.ts`.
 * **Connects to:** `ToolRunner.tsx`; tests mock this endpoint (`tests/tools.spec.ts`).
 */
import { ToolError } from "./engines/errors";
import { TOOL_LIMITS, fileExtension, mimeForExtension } from "./registry";
import type { Progress, ToolResult } from "./device-jobs";

const SUPABASE_URL = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) || "https://iyrpplpvggsdsubwmudw.supabase.co").replace(/\/$/, "");
const SUPABASE_PUBLISHABLE_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || "sb_publishable_TV6S_N2Zp2bE6ew3U1LPKg_iiCMMam3";

export const TOOL_JOBS_URL = `${SUPABASE_URL}/functions/v1/tool-jobs`;

export const SERVER_UNAVAILABLE = "The conversion server isn't available right now. Please try again in a few minutes.";

type JobStatus = "created" | "running" | "done" | "failed" | "expired";
type StatusResponse = {
  status: JobStatus;
  progress?: number;
  stage?: string;
  output?: { name: string; mime: string; bytes: number; url: string };
  error?: string;
};
type CreateResponse = { job_id: string; job_token: string; uploads: { name: string; url: string }[]; expires_at?: string };

function messageForStatus(status: number, body: { error?: string } | null): string {
  if (status === 429) {
    return `You've reached the free limit of ${TOOL_LIMITS.anon_jobs_per_hour} server conversions an hour. Try again later, or use the Jokuh app.`;
  }
  if (status === 413) return `Files can be up to ${TOOL_LIMITS.anon_server_mb} MB each here. The Jokuh app takes up to ${Math.round(TOOL_LIMITS.user_server_mb / 1024)} GB.`;
  if (status === 415 || (status === 400 && /type|format|mime/i.test(body?.error ?? ""))) return "That file type isn't supported by this tool.";
  if (status === 400) return "The server couldn't accept that file. Check the file and try again.";
  return SERVER_UNAVAILABLE;
}

async function call<T>(action: string, payload: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(TOOL_JOBS_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_PUBLISHABLE_KEY },
      body: JSON.stringify({ action, ...payload }),
      signal,
    });
  } catch (error) {
    if ((error as Error)?.name === "AbortError") throw error;
    throw new ToolError(SERVER_UNAVAILABLE);
  }
  const body = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !body) throw new ToolError(messageForStatus(res.status, body));
  return body;
}

/** PUT with upload progress (fetch can't report upload progress). */
function putFile(url: string, file: File, onProgress: (fraction: number) => void, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", file.type || mimeForExtension(fileExtension(file.name)));
    xhr.setRequestHeader("x-upsert", "false");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded / event.total);
    };
    xhr.onload = () => (xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new ToolError(SERVER_UNAVAILABLE)));
    xhr.onerror = () => reject(new ToolError("The upload was interrupted. Check your connection and try again."));
    xhr.onabort = () => reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
    signal?.addEventListener("abort", () => xhr.abort(), { once: true });
    xhr.send(file);
  });
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(Object.assign(new Error("aborted"), { name: "AbortError" }));
      },
      { once: true },
    );
  });
}

/** Server progress may be 0–1 or 0–100; normalise to 0–1. */
function normaliseProgress(progress: number | undefined): number | undefined {
  if (typeof progress !== "number" || !Number.isFinite(progress)) return undefined;
  const fraction = progress > 1 ? progress / 100 : progress;
  return Math.min(1, Math.max(0, fraction));
}

/** Checks the anon size cap before anything is uploaded. Returns the sentence to show, or null. */
export function serverSizeProblem(files: File[]): string | null {
  const max = TOOL_LIMITS.anon_server_mb * 1024 * 1024;
  const big = files.find((f) => f.size > max);
  if (!big) return null;
  return `"${big.name}" is over ${TOOL_LIMITS.anon_server_mb} MB, the limit here. The Jokuh app takes files up to ${Math.round(TOOL_LIMITS.user_server_mb / 1024)} GB.`;
}

export async function runServerJob(
  toolId: string,
  output: string,
  inputs: File[],
  options: Record<string, string>,
  onProgress: (p: Progress) => void,
  signal?: AbortSignal,
): Promise<ToolResult> {
  const sizeProblem = serverSizeProblem(inputs);
  if (sizeProblem) throw new ToolError(sizeProblem);
  const inputBytes = inputs.reduce((sum, f) => sum + f.size, 0);

  onProgress({ stage: "Starting", fraction: 0 });
  const created = await call<CreateResponse>(
    "create",
    {
      tool: toolId,
      to: output,
      options,
      files: inputs.map((f) => ({ name: f.name, bytes: f.size, mime: f.type || mimeForExtension(fileExtension(f.name)) })),
    },
    signal,
  );
  if (!created.job_id || !created.job_token || !Array.isArray(created.uploads) || created.uploads.length !== inputs.length) {
    throw new ToolError(SERVER_UNAVAILABLE);
  }

  let uploaded = 0;
  for (let i = 0; i < inputs.length; i++) {
    const file = inputs[i]!;
    await putFile(
      created.uploads[i]!.url,
      file,
      (fraction) => onProgress({ stage: "Uploading", fraction: inputBytes ? (uploaded + file.size * fraction) / inputBytes : fraction }),
      signal,
    );
    uploaded += file.size;
  }

  const auth = { job_id: created.job_id, job_token: created.job_token };
  await call("start", auth, signal);
  onProgress({ stage: "Converting" });

  const started = Date.now();
  let polls = 0;
  for (;;) {
    await sleep(polls < 10 ? 1000 : polls < 20 ? 2000 : 3000, signal);
    polls++;
    const status = await call<StatusResponse>("status", auth, signal);
    if (status.status === "done" && status.output?.url) {
      onProgress({ stage: "Downloading", fraction: 1 });
      let res: Response;
      try {
        res = await fetch(status.output.url, { signal });
      } catch (error) {
        if ((error as Error)?.name === "AbortError") throw error;
        throw new ToolError("The result couldn't be downloaded. Try again.");
      }
      if (!res.ok) throw new ToolError("The result has expired or couldn't be downloaded. Please convert again.");
      const blob = await res.blob();
      const typed = blob.type ? blob : new Blob([blob], { type: status.output.mime });
      return { files: [{ name: status.output.name, blob: typed }], inputBytes };
    }
    if (status.status === "failed") {
      throw new ToolError(
        status.error && status.error.length < 160 && !/[{}<>]/.test(status.error)
          ? status.error
          : "The server couldn't convert that file. Check that it isn't damaged and try again.",
      );
    }
    if (status.status === "expired") throw new ToolError("This job expired. Please convert again.");
    const fraction = normaliseProgress(status.progress);
    const stage = status.stage?.trim() || (status.status === "created" ? "Waiting for the server" : "Converting");
    onProgress({ stage, fraction });
    if (Date.now() - started > 20 * 60 * 1000) throw new ToolError("This is taking too long. Please try again with a shorter or smaller file.");
  }
}
