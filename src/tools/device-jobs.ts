/**
 * **Purpose:** Runs a file tool in the browser for jokuh.com/tools. Each engine is a dynamic import, so a page only
 * downloads the code for its own job (pdf-lib for merge, pdf.js for PDF → JPG, fflate for zip, …).
 * **Connects to:** `ToolRunner.tsx` (caller), `engines/*`, registry `run.web.device`.
 * Progress is honest: per-file / per-page counts, never a timer.
 */
import { renameExtension, ToolError } from "./engines/errors";
import { fileExtension, type ToolDef } from "./registry";

export type ToolResultFile = { name: string; blob: Blob; note?: string };
export type ToolResult = {
  files: ToolResultFile[];
  /** Total input bytes, for "4.1 MB → 1.2 MB". */
  inputBytes: number;
  /** One line under the result ("Already as small as it gets: kept the original"). */
  note?: string;
};

export type Progress = { stage: string; fraction?: number };

/** Warms the engine module for a tool while the visitor picks options, so Convert feels instant. */
export function preloadDeviceEngine(tool: ToolDef, output: string): void {
  switch (tool.id) {
    case "image-convert":
    case "compress-image":
    case "resize-image":
      void import("./engines/image");
      break;
    case "images-to-pdf":
    case "merge-pdf":
    case "split-pdf":
      void import("./engines/pdf");
      break;
    case "pdf-to-images":
      void import("./engines/pdf-render");
      break;
    case "data-convert":
      void import("./engines/data");
      break;
    case "zip-files":
    case "unzip":
      void import("./engines/archive");
      break;
    default:
      void output;
  }
}

async function zipIfMany(files: ToolResultFile[], zipName: string): Promise<ToolResultFile[]> {
  if (files.length <= 1) return files;
  const { zipBlobs } = await import("./engines/archive");
  return [{ name: zipName, blob: await zipBlobs(files) }, ...files];
}

export async function runDeviceJob(
  tool: ToolDef,
  output: string,
  inputs: File[],
  options: Record<string, string>,
  onProgress: (p: Progress) => void,
): Promise<ToolResult> {
  const inputBytes = inputs.reduce((sum, f) => sum + f.size, 0);
  const count = inputs.length;
  const each = (i: number, verb: string) =>
    onProgress({ stage: count > 1 ? `${verb} ${i + 1} of ${count}` : verb, fraction: count > 1 ? i / count : undefined });

  switch (tool.id) {
    case "image-convert": {
      const { convertImage } = await import("./engines/image");
      const files: ToolResultFile[] = [];
      for (let i = 0; i < count; i++) {
        each(i, "Converting");
        const file = inputs[i]!;
        const blob = await convertImage(file, output as "jpg" | "png" | "webp");
        files.push({ name: renameExtension(file.name, output), blob });
      }
      return { files: await zipIfMany(files, `converted-${output}.zip`), inputBytes };
    }
    case "compress-image": {
      const { compressImage } = await import("./engines/image");
      const files: ToolResultFile[] = [];
      let kept = 0;
      for (let i = 0; i < count; i++) {
        each(i, "Compressing");
        const file = inputs[i]!;
        const result = await compressImage(file, fileExtension(file.name), options.quality ?? "balanced");
        if (result.kept) kept++;
        files.push({
          name: result.kept ? file.name : file.name.replace(/(\.[^.]+)?$/, (ext) => `-compressed${ext}`),
          blob: result.blob,
          note: result.kept ? "Already as small as it gets at this setting, so this is the original." : undefined,
        });
      }
      return {
        files: await zipIfMany(files, "compressed-images.zip"),
        inputBytes,
        note: kept === count ? "These images are already well compressed; try Small for a bigger saving." : undefined,
      };
    }
    case "resize-image": {
      const { resizeImage } = await import("./engines/image");
      const maxSide = Number(options.max_side ?? "1080") || 1080;
      const files: ToolResultFile[] = [];
      for (let i = 0; i < count; i++) {
        each(i, "Resizing");
        const file = inputs[i]!;
        const result = await resizeImage(file, fileExtension(file.name), maxSide);
        files.push({
          name: result.kept ? file.name : renameExtension(file.name.replace(/(\.[^.]+)?$/, `-${maxSide}$1`), result.format),
          blob: result.blob,
          note: result.kept ? `Already ${maxSide} px or smaller, so it was left as is.` : undefined,
        });
      }
      return { files: await zipIfMany(files, `resized-${maxSide}.zip`), inputBytes };
    }
    case "images-to-pdf": {
      const { imagesToPdf } = await import("./engines/pdf");
      onProgress({ stage: "Making PDF", fraction: 0 });
      const blob = await imagesToPdf(inputs, (done) => onProgress({ stage: `Adding image ${Math.min(done + 1, count)} of ${count}`, fraction: done / count }));
      return { files: [{ name: count === 1 ? renameExtension(inputs[0]!.name, "pdf") : "images.pdf", blob }], inputBytes };
    }
    case "merge-pdf": {
      const { mergePdfs } = await import("./engines/pdf");
      onProgress({ stage: "Merging", fraction: 0 });
      const blob = await mergePdfs(inputs, (done) => onProgress({ stage: `Merging ${Math.min(done + 1, count)} of ${count}`, fraction: done / count }));
      return { files: [{ name: "merged.pdf", blob }], inputBytes };
    }
    case "split-pdf": {
      const { splitPdf } = await import("./engines/pdf");
      onProgress({ stage: "Splitting" });
      const parts = await splitPdf(inputs[0]!, options.pages ?? "");
      const base = inputs[0]!.name.replace(/\.pdf$/i, "");
      return { files: await zipIfMany(parts, `${base}-pages.zip`), inputBytes };
    }
    case "pdf-to-images": {
      const { pdfToImages } = await import("./engines/pdf-render");
      onProgress({ stage: "Opening PDF" });
      const pages = await pdfToImages(inputs[0]!, output === "png" ? "png" : "jpg", (done, total) =>
        onProgress({ stage: `Rendering page ${Math.min(done + 1, total)} of ${total}`, fraction: done / total }),
      );
      const base = inputs[0]!.name.replace(/\.pdf$/i, "");
      return { files: await zipIfMany(pages, `${base}-${output}.zip`), inputBytes };
    }
    case "data-convert": {
      const { convertData } = await import("./engines/data");
      const file = inputs[0]!;
      const from = fileExtension(file.name);
      if (!["csv", "tsv", "json", "xlsx"].includes(from)) throw new ToolError("Choose a CSV, TSV, JSON or Excel (.xlsx) file.");
      if (from === output) throw new ToolError(`That file is already ${output.toUpperCase()}. Pick a different format.`);
      onProgress({ stage: "Converting" });
      const blob = await convertData(file, from as "csv", output as "csv");
      return { files: [{ name: renameExtension(file.name, output), blob }], inputBytes };
    }
    case "zip-files": {
      const { zipBlobs } = await import("./engines/archive");
      onProgress({ stage: "Packing" });
      const blob = await zipBlobs(inputs.map((f) => ({ name: f.name, blob: f })));
      return { files: [{ name: count === 1 ? renameExtension(inputs[0]!.name, "zip") : "files.zip", blob }], inputBytes };
    }
    case "unzip": {
      const { unzipFile } = await import("./engines/archive");
      onProgress({ stage: "Unpacking" });
      const files = await unzipFile(inputs[0]!);
      return { files: files.map((f) => ({ name: f.name, blob: f.blob, note: f.path !== f.name ? f.path : undefined })), inputBytes };
    }
    default:
      throw new ToolError("This tool isn't available in the browser yet.");
  }
}
