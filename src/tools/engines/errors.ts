/**
 * **Purpose:** One error type for every tool engine. `message` is a single plain sentence shown to the visitor
 * as is, so engines must never put stack traces, file contents or internal codes in it.
 */
export class ToolError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolError";
  }
}

/** The visitor-facing sentence for any thrown value. */
export function toolErrorMessage(error: unknown, fallback = "Something went wrong with that file. Try again, or try a different file."): string {
  if (error instanceof ToolError) return error.message;
  if (error && typeof error === "object" && (error as { name?: string }).name === "AbortError") return "Stopped.";
  return fallback;
}

/** Output file name: `holiday.HEIC` + `jpg` → `holiday.jpg`. */
export function renameExtension(name: string, ext: string): string {
  const dot = name.lastIndexOf(".");
  const base = dot > 0 ? name.slice(0, dot) : name || "file";
  return `${base}.${ext}`;
}

/** Lets the browser paint progress between heavy synchronous steps. */
export function nextFrame(): Promise<void> {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === "function") requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 0);
  });
}
