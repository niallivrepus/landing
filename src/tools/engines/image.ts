/**
 * **Purpose:** In-browser image work for jokuh.com/tools: convert (JPG/PNG/WebP), compress, resize. Decodes with
 * `createImageBitmap` (EXIF orientation applied), draws to a canvas, encodes with `canvas.toBlob`. PNG compression
 * goes through `png-quant.ts`. HEIC/AVIF/TIFF never reach here: the registry routes them to the server.
 * **Connects to:** `device-jobs.ts`, `engines/pdf.ts` (re-encode before embedding).
 */
import { ToolError, nextFrame } from "./errors";

export type ImageFormat = "jpg" | "png" | "webp";

const MIME: Record<ImageFormat, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" };

type Decoded = { source: CanvasImageSource; width: number; height: number; close: () => void };

export async function decodeImage(file: Blob): Promise<Decoded> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bitmap, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() };
    } catch {
      /* fall through to <img>, which some browsers decode more formats with */
    }
  }
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.decoding = "async";
  img.src = url;
  try {
    await img.decode();
  } catch {
    URL.revokeObjectURL(url);
    throw new ToolError("This browser can't open that image. Try a JPG, PNG or WebP file.");
  }
  return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
}

function makeCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new ToolError("The image is too large for this browser to process. Try a smaller image."));
          return;
        }
        if (blob.type !== MIME[format]) {
          reject(new ToolError(`This browser can't save ${format === "webp" ? "WebP" : format.toUpperCase()} images. Try Chrome, Edge or Firefox, or the Jokuh app.`));
          return;
        }
        resolve(blob);
      },
      MIME[format],
      quality,
    );
  });
}

/** Draws the image at `maxSide` (never upscales). JPG gets a white background since it has no transparency. */
async function draw(file: Blob, format: ImageFormat, maxSide?: number): Promise<HTMLCanvasElement> {
  const decoded = await decodeImage(file);
  try {
    const scale = maxSide ? Math.min(1, maxSide / Math.max(decoded.width, decoded.height)) : 1;
    const width = Math.max(1, Math.round(decoded.width * scale));
    const height = Math.max(1, Math.round(decoded.height * scale));
    const canvas = makeCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ToolError("This browser can't process images right now.");
    if (format === "jpg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(decoded.source, 0, 0, width, height);
    return canvas;
  } finally {
    decoded.close();
  }
}

export async function convertImage(file: Blob, to: ImageFormat, opts: { quality?: number; maxSide?: number } = {}): Promise<Blob> {
  const canvas = await draw(file, to, opts.maxSide);
  await nextFrame();
  return canvasToBlob(canvas, to, to === "png" ? undefined : (opts.quality ?? 0.92));
}

/** Image format for an input extension, or null when the browser path can't write it. */
export function sameFormat(ext: string): ImageFormat | null {
  if (ext === "jpg" || ext === "jpeg") return "jpg";
  if (ext === "png") return "png";
  if (ext === "webp") return "webp";
  return null;
}

const QUALITY = { small: 0.6, balanced: 0.75, high: 0.88 } as const;
const PNG_COLORS = { small: 64, balanced: 256 } as const;

/**
 * Compress in the same format. Returns `{ blob, kept: true }` with the original when the result isn't smaller,
 * so the visitor never downloads a "compressed" file that grew.
 */
export async function compressImage(file: File, ext: string, preset: string): Promise<{ blob: Blob; kept: boolean }> {
  const format = sameFormat(ext);
  if (!format) throw new ToolError("Compression works on JPG, PNG and WebP images.");
  const level = (preset in QUALITY ? preset : "balanced") as keyof typeof QUALITY;
  let blob: Blob;
  if (format === "png") {
    const canvas = await draw(file, "png");
    if (level === "high") {
      blob = await canvasToBlob(canvas, "png");
    } else {
      const ctx = canvas.getContext("2d")!;
      const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      await nextFrame();
      const { quantizePng } = await import("./png-quant");
      const bytes = quantizePng(data, canvas.width, canvas.height, PNG_COLORS[level]);
      blob = new Blob([bytes as BlobPart], { type: "image/png" });
    }
  } else {
    blob = await convertImage(file, format, { quality: QUALITY[level] });
  }
  if (blob.size >= file.size) return { blob: file, kept: true };
  return { blob, kept: false };
}

export async function resizeImage(file: File, ext: string, maxSide: number): Promise<{ blob: Blob; format: ImageFormat; kept: boolean }> {
  const format = sameFormat(ext) ?? "png";
  const decoded = await decodeImage(file);
  const longest = Math.max(decoded.width, decoded.height);
  decoded.close();
  if (longest <= maxSide && sameFormat(ext)) return { blob: file, format, kept: true };
  const blob = await convertImage(file, format, { maxSide, quality: 0.9 });
  return { blob, format, kept: false };
}

/** Orientation tag from a JPEG's EXIF block (1 = upright), or 1 when absent/unreadable. */
export function jpegOrientation(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.byteLength < 4 || view.getUint16(0) !== 0xffd8) return 1;
  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset);
    const length = view.getUint16(offset + 2);
    if (marker === 0xffe1 && view.getUint32(offset + 4) === 0x45786966) {
      const tiff = offset + 10;
      const little = view.getUint16(tiff) === 0x4949;
      const ifd = tiff + view.getUint32(tiff + 4, little);
      const entries = view.getUint16(ifd, little);
      for (let i = 0; i < entries; i++) {
        const entry = ifd + 2 + i * 12;
        if (entry + 10 > view.byteLength) return 1;
        if (view.getUint16(entry, little) === 0x0112) return view.getUint16(entry + 8, little);
      }
      return 1;
    }
    if ((marker & 0xff00) !== 0xff00) return 1;
    offset += 2 + length;
  }
  return 1;
}
