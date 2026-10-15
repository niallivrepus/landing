/**
 * **Purpose:** pdf.js in the browser: render PDF pages to JPG/PNG (144 DPI) and pull plain text for the word
 * counter. Worker served same-origin from the bundle, like `pitch-deck-pdf-render.ts`.
 * **Connects to:** `device-jobs.ts`, `TextToolRunner` (word count from PDF).
 */
import pdfjsWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";
import { ToolError, nextFrame } from "./errors";

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;

function loadPdfJs(): Promise<PdfJs> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;
      return mod;
    });
  }
  return pdfjsPromise;
}

async function openPdf(file: File) {
  const pdfjs = await loadPdfJs();
  const data = new Uint8Array(await file.arrayBuffer());
  try {
    return await pdfjs.getDocument({ data }).promise;
  } catch (error) {
    if ((error as { name?: string })?.name === "PasswordException") {
      throw new ToolError(`"${file.name}" is password-protected. Remove the password first, then try again.`);
    }
    throw new ToolError(`"${file.name}" doesn't look like a valid PDF.`);
  }
}

/** Renders every page at 2× (144 DPI). JPG pages get a white background. */
export async function pdfToImages(
  file: File,
  format: "jpg" | "png",
  onProgress?: (done: number, total: number) => void,
): Promise<{ name: string; blob: Blob }[]> {
  const pdf = await openPdf(file);
  const base = file.name.replace(/\.pdf$/i, "") || "page";
  const width = String(pdf.numPages).length;
  const results: { name: string; blob: Blob }[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const viewport = page.getViewport({ scale: 2 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new ToolError("This browser can't render PDF pages right now.");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      const mime = format === "jpg" ? "image/jpeg" : "image/png";
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, 0.92));
      if (!blob) throw new ToolError("A page was too large to render in this browser.");
      results.push({
        name: pdf.numPages === 1 ? `${base}.${format}` : `${base}-${String(n).padStart(width, "0")}.${format}`,
        blob,
      });
      page.cleanup();
      onProgress?.(n, pdf.numPages);
      await nextFrame();
    }
  } finally {
    void pdf.destroy();
  }
  return results;
}

export async function pdfText(file: File): Promise<string> {
  const pdf = await openPdf(file);
  const parts: string[] = [];
  try {
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const content = await page.getTextContent();
      let line = "";
      for (const item of content.items) {
        if (!("str" in item)) continue;
        line += item.str;
        if (item.hasEOL) {
          parts.push(line);
          line = "";
        }
      }
      if (line) parts.push(line);
      parts.push("");
    }
  } finally {
    void pdf.destroy();
  }
  return parts.join("\n");
}
