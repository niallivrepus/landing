/**
 * **Purpose:** Lossy PNG compression in the browser: median-cut palette (≤ 256 colors, alpha kept) and an indexed
 * PNG writer (PLTE + tRNS + IDAT, zlib via fflate). Same idea as pngquant, kept small. Used by "Compress PNG".
 * **Connects to:** `engines/image.ts` (`compressImage`).
 */
import { zlibSync } from "fflate";

type Box = { pixels: Uint32Array; rMin: number; rMax: number; gMin: number; gMax: number; bMin: number; bMax: number; aMin: number; aMax: number };

function channel(c: number, shift: number): number {
  return (c >>> shift) & 0xff;
}

function makeBox(pixels: Uint32Array): Box {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0, aMin = 255, aMax = 0;
  for (let i = 0; i < pixels.length; i++) {
    const c = pixels[i]!;
    const r = c & 0xff, g = (c >>> 8) & 0xff, b = (c >>> 16) & 0xff, a = c >>> 24;
    if (r < rMin) rMin = r; if (r > rMax) rMax = r;
    if (g < gMin) gMin = g; if (g > gMax) gMax = g;
    if (b < bMin) bMin = b; if (b > bMax) bMax = b;
    if (a < aMin) aMin = a; if (a > aMax) aMax = a;
  }
  return { pixels, rMin, rMax, gMin, gMax, bMin, bMax, aMin, aMax };
}

function boxScore(box: Box): number {
  const range = Math.max(box.rMax - box.rMin, box.gMax - box.gMin, box.bMax - box.bMin, box.aMax - box.aMin);
  return range * Math.sqrt(box.pixels.length);
}

function splitBox(box: Box): [Box, Box] | null {
  const ranges = [box.rMax - box.rMin, box.gMax - box.gMin, box.bMax - box.bMin, box.aMax - box.aMin];
  const widest = ranges.indexOf(Math.max(...ranges));
  if (ranges[widest] === 0 || box.pixels.length < 2) return null;
  const shift = widest * 8;
  const sorted = box.pixels.slice().sort((a, b) => channel(a, shift) - channel(b, shift));
  const mid = sorted.length >> 1;
  return [makeBox(sorted.subarray(0, mid)), makeBox(sorted.subarray(mid))];
}

/** Median-cut palette from RGBA bytes. Returns packed ABGR colors (little-endian RGBA as uint32). */
export function buildPalette(rgba: Uint8ClampedArray, maxColors: number): Uint32Array {
  const all = new Uint32Array(rgba.buffer, rgba.byteOffset, rgba.byteLength >> 2);
  // Sample at most ~200k pixels so huge photos stay fast.
  const step = Math.max(1, Math.floor(all.length / 200_000));
  const sample = new Uint32Array(Math.ceil(all.length / step));
  for (let i = 0, j = 0; i < all.length; i += step, j++) sample[j] = all[i]!;
  let boxes: Box[] = [makeBox(sample)];
  while (boxes.length < maxColors) {
    let best = -1;
    let bestScore = 0;
    boxes.forEach((box, index) => {
      const score = boxScore(box);
      if (score > bestScore) {
        bestScore = score;
        best = index;
      }
    });
    if (best < 0) break;
    const parts = splitBox(boxes[best]!);
    if (!parts) break;
    boxes = [...boxes.slice(0, best), ...parts, ...boxes.slice(best + 1)];
  }
  const palette = new Uint32Array(boxes.length);
  boxes.forEach((box, index) => {
    let r = 0, g = 0, b = 0, a = 0;
    for (let i = 0; i < box.pixels.length; i++) {
      const c = box.pixels[i]!;
      r += c & 0xff; g += (c >>> 8) & 0xff; b += (c >>> 16) & 0xff; a += c >>> 24;
    }
    const n = box.pixels.length || 1;
    palette[index] = (Math.round(a / n) << 24) | (Math.round(b / n) << 16) | (Math.round(g / n) << 8) | Math.round(r / n);
  });
  return palette;
}

/**
 * Maps every pixel to its nearest palette index with Floyd–Steinberg dithering (like pngquant), so gradients
 * don't band. Nearest-color lookups are cached per 5-bit-per-channel color.
 */
export function mapToPalette(rgba: Uint8ClampedArray, palette: Uint32Array, width: number, height: number): Uint8Array {
  const out = new Uint8Array(width * height);
  const cache = new Map<number, number>();
  const n = palette.length;
  const pr = new Int32Array(n), pg = new Int32Array(n), pb = new Int32Array(n), pa = new Int32Array(n);
  palette.forEach((c, i) => {
    pr[i] = c & 0xff; pg[i] = (c >>> 8) & 0xff; pb[i] = (c >>> 16) & 0xff; pa[i] = c >>> 24;
  });
  const nearest = (r: number, g: number, b: number, a: number): number => {
    const key = ((r >> 3) << 15) | ((g >> 3) << 10) | ((b >> 3) << 5) | (a >> 3);
    let index = cache.get(key);
    if (index !== undefined) return index;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < n; i++) {
      const dr = r - pr[i]!, dg = g - pg[i]!, db = b - pb[i]!, da = a - pa[i]!;
      const dist = dr * dr * 2 + dg * dg * 4 + db * db + da * da * 3;
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    cache.set(key, best);
    return best;
  };
  // Error rows for the current and next line (RGBA, with a 1-pixel margin each side).
  let cur = new Float32Array((width + 2) * 4);
  let next = new Float32Array((width + 2) * 4);
  const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      const e = (x + 1) * 4;
      const a0 = rgba[p + 3]!;
      // Fully transparent pixels carry no visible error.
      const r = a0 === 0 ? 0 : clamp(rgba[p]! + cur[e]!);
      const g = a0 === 0 ? 0 : clamp(rgba[p + 1]! + cur[e + 1]!);
      const b = a0 === 0 ? 0 : clamp(rgba[p + 2]! + cur[e + 2]!);
      const a = clamp(a0 + cur[e + 3]!);
      const index = nearest(Math.round(r), Math.round(g), Math.round(b), Math.round(a));
      out[y * width + x] = index;
      if (a0 === 0) continue;
      const errs = [r - pr[index]!, g - pg[index]!, b - pb[index]!, a - pa[index]!];
      for (let k = 0; k < 4; k++) {
        const err = errs[k]! * 0.75; // damped, as pngquant does, to keep noise down
        cur[e + 4 + k]! += (err * 7) / 16;
        next[e - 4 + k]! += (err * 3) / 16;
        next[e + k]! += (err * 5) / 16;
        next[e + 4 + k]! += err / 16;
      }
    }
    [cur, next] = [next, cur];
    next.fill(0);
  }
  return out;
}

let crcTable: Uint32Array | null = null;
function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]!) & 0xff]! ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

/** Writes an 8-bit indexed PNG. */
export function encodeIndexedPng(width: number, height: number, indices: Uint8Array, palette: Uint32Array): Uint8Array {
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // indexed color
  const plte = new Uint8Array(palette.length * 3);
  const trns = new Uint8Array(palette.length);
  let hasAlpha = false;
  palette.forEach((c, i) => {
    plte[i * 3] = c & 0xff;
    plte[i * 3 + 1] = (c >>> 8) & 0xff;
    plte[i * 3 + 2] = (c >>> 16) & 0xff;
    trns[i] = c >>> 24;
    if (trns[i] !== 255) hasAlpha = true;
  });
  const raw = new Uint8Array((width + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width + 1)] = 0; // filter: none (palette images compress best unfiltered)
    raw.set(indices.subarray(y * width, (y + 1) * width), y * (width + 1) + 1);
  }
  const idat = zlibSync(raw, { level: 9 });
  const signature = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [signature, chunk("IHDR", ihdr), chunk("PLTE", plte)];
  if (hasAlpha) parts.push(chunk("tRNS", trns));
  parts.push(chunk("IDAT", idat), chunk("IEND", new Uint8Array(0)));
  const total = parts.reduce((sum, p) => sum + p.length, 0);
  const png = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    png.set(part, offset);
    offset += part.length;
  }
  return png;
}

/** RGBA pixels → palette PNG bytes with at most `colors` colors. */
export function quantizePng(rgba: Uint8ClampedArray, width: number, height: number, colors: number): Uint8Array {
  const palette = buildPalette(rgba, colors);
  const indices = mapToPalette(rgba, palette, width, height);
  return encodeIndexedPng(width, height, indices, palette);
}
