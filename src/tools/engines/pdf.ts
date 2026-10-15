/**
 * **Purpose:** In-browser PDF work with pdf-lib: merge, split / extract pages, images → PDF.
 * Pages are copied, never re-rendered, so text stays selectable and nothing is re-compressed.
 * **Connects to:** `device-jobs.ts`; `engines/image.ts` for formats pdf-lib can't embed directly.
 */
import { PDFDocument } from "pdf-lib";
import { ToolError, nextFrame } from "./errors";
import { convertImage, jpegOrientation } from "./image";

async function loadPdf(file: File): Promise<PDFDocument> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  try {
    return await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (error) {
    const name = (error as { name?: string; message?: string })?.name ?? "";
    const message = (error as { message?: string })?.message ?? "";
    if (name === "EncryptedPDFError" || /encrypt/i.test(message)) {
      throw new ToolError(`"${file.name}" is password-protected. Remove the password first, then try again.`);
    }
    throw new ToolError(`"${file.name}" doesn't look like a valid PDF.`);
  }
}

function pdfBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: "application/pdf" });
}

export async function mergePdfs(files: File[], onProgress?: (done: number) => void): Promise<Blob> {
  if (files.length < 2) throw new ToolError("Add at least two PDFs to merge.");
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const doc = await loadPdf(files[i]!);
    const pages = await out.copyPages(doc, doc.getPageIndices());
    pages.forEach((page) => out.addPage(page));
    onProgress?.(i + 1);
    await nextFrame();
  }
  return pdfBlob(await out.save());
}

/**
 * Parses "1-3, 5, 8-" into zero-based page indices (in the order given, duplicates removed).
 * Throws a plain sentence when a range is outside the document.
 */
export function parsePageSpec(spec: string, pageCount: number): number[] {
  const out: number[] = [];
  const seen = new Set<number>();
  const parts = spec.split(/[,;\s]+/).filter(Boolean);
  for (const part of parts) {
    const match = /^(\d*)\s*-\s*(\d*)$/.exec(part) ?? /^(\d+)()$/.exec(part);
    if (!match) throw new ToolError(`"${part}" isn't a page or range. Use something like 1-3, 5.`);
    const single = !part.includes("-");
    const start = match[1] ? Number(match[1]) : 1;
    const end = single ? start : match[2] ? Number(match[2]) : pageCount;
    if (start < 1 || end > pageCount || start > end) {
      throw new ToolError(`This PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}; "${part}" is outside it.`);
    }
    for (let p = start; p <= end; p++) {
      if (!seen.has(p - 1)) {
        seen.add(p - 1);
        out.push(p - 1);
      }
    }
  }
  return out;
}

/**
 * With a page spec: one PDF with those pages. Without: one PDF per page (the caller zips them).
 */
export async function splitPdf(file: File, spec: string): Promise<{ name: string; blob: Blob }[]> {
  const doc = await loadPdf(file);
  const count = doc.getPageCount();
  const base = file.name.replace(/\.pdf$/i, "") || "document";
  if (spec.trim()) {
    const indices = parsePageSpec(spec, count);
    if (!indices.length) throw new ToolError("Choose at least one page.");
    const out = await PDFDocument.create();
    (await out.copyPages(doc, indices)).forEach((page) => out.addPage(page));
    const label = spec.replace(/\s+/g, "").replace(/[^0-9,-]/g, "");
    return [{ name: `${base}-pages-${label}.pdf`, blob: pdfBlob(await out.save()) }];
  }
  if (count < 2) throw new ToolError("This PDF has only one page, so there's nothing to split.");
  const results: { name: string; blob: Blob }[] = [];
  const width = String(count).length;
  for (let i = 0; i < count; i++) {
    const out = await PDFDocument.create();
    const [page] = await out.copyPages(doc, [i]);
    out.addPage(page!);
    results.push({ name: `${base}-page-${String(i + 1).padStart(width, "0")}.pdf`, blob: pdfBlob(await out.save()) });
    if (i % 10 === 9) await nextFrame();
  }
  return results;
}

const A4 = { w: 595.28, h: 841.89 };
const MARGIN = 24;

/** Each image on its own A4 page (portrait or landscape to match the image), fitted inside a small margin. */
export async function imagesToPdf(files: File[], onProgress?: (done: number) => void): Promise<Blob> {
  const out = await PDFDocument.create();
  for (let i = 0; i < files.length; i++) {
    const file = files[i]!;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    let image;
    try {
      if (isJpg && jpegOrientation(bytes) === 1) {
        image = await out.embedJpg(bytes);
      } else if (isPng) {
        image = await out.embedPng(bytes);
      } else {
        // Rotated phone JPGs, WebP, GIF, BMP: let the browser decode (and apply EXIF rotation), then embed.
        const jpg = await convertImage(file, "jpg", { quality: 0.92 });
        image = await out.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
      }
    } catch (error) {
      if (error instanceof ToolError) throw error;
      throw new ToolError(`"${file.name}" couldn't be added. Try saving it as JPG or PNG first.`);
    }
    const landscape = image.width > image.height;
    const pageW = landscape ? A4.h : A4.w;
    const pageH = landscape ? A4.w : A4.h;
    const scale = Math.min((pageW - MARGIN * 2) / image.width, (pageH - MARGIN * 2) / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    const page = out.addPage([pageW, pageH]);
    page.drawImage(image, { x: (pageW - w) / 2, y: (pageH - h) / 2, width: w, height: h });
    onProgress?.(i + 1);
    await nextFrame();
  }
  return pdfBlob(await out.save());
}
