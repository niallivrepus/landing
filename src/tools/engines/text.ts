/**
 * **Purpose:** Pure text utilities for jokuh.com/tools: password generator, Base64, color and timestamp
 * conversion, word count. All local; nothing leaves the browser.
 * **Connects to:** `TextToolRunner.tsx`.
 */

// ---------- password ----------

const CHARSET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_=+?";

/** 256 short, common, unambiguous words: 8 bits each. */
// prettier-ignore
const WORDS = "able acid aged also area army away baby back bake ball band bank barn base bath bead beam bean bear beat bell belt bend best bike bird bite blue boat body bold bone book boot born boss bowl brave bread brick bright brush cake calm camp card care cart case cash cast cave chalk chef chip city clay clip coal coat code coin cold comb cook cool copy coral corn cozy crab crew crop crow cube cup curl dart dawn deep deer desk dial dice dish dock door dove draw drum duck dune dust eagle earth east echo edge epic even fair farm fast fern field film fire fish flag flat flex foam fog fold food fork fox free frog fuel full game gate gear gift glad glow goat gold golf good grape grass green grid grin gulf hail half hall hand harp hawk heat herb hero hill hive home honey hook horn hug idea inch iron jade jam jazz jelly jet join joke juice jump keen kelp key kind king kite knee lake lamb lamp land lark lava lawn leaf lemon lens lily lime lion loaf lock loft loud lucky lunar mango maple mars mask meadow melon milk mint moon moss moth mule nest nice night noble north nova oak oasis ocean olive onion orbit otter owl palm panda paper park peach pearl pine plum polar pond pony quiet radio rain reef rice river robin rock roof rose ruby sage sail salt sand silk sky snow solar song spark star stone sun swan tide tiger toast trail tulip violet wave willow wind wolf".split(" ");

function randomIndex(max: number): number {
  // Rejection sampling: no modulo bias.
  const limit = Math.floor(0x100000000 / max) * max;
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return buf[0]! % max;
  }
}

export function generatePassword(length: number, style: "random" | "words"): { value: string; bits: number } {
  if (style === "words") {
    const words: string[] = [];
    let total = 0;
    while (total < length) {
      const word = WORDS[randomIndex(WORDS.length)]!;
      words.push(word);
      total += word.length + 1;
    }
    const digit = String(randomIndex(10));
    const at = randomIndex(words.length);
    words[at] = `${words[at]![0]!.toUpperCase()}${words[at]!.slice(1)}${digit}`;
    return { value: words.join("-"), bits: Math.floor(words.length * Math.log2(WORDS.length) + Math.log2(10) + Math.log2(words.length)) };
  }
  let value = "";
  for (let i = 0; i < length; i++) value += CHARSET[randomIndex(CHARSET.length)];
  return { value, bits: Math.floor(length * Math.log2(CHARSET.length)) };
}

// ---------- base64 ----------

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  return btoa(binary);
}

export function base64ToBytes(text: string): Uint8Array {
  let clean = text.trim().replace(/^data:[^,]*,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) throw new Error("invalid");
  while (clean.length % 4) clean += "=";
  const binary = atob(clean);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export function encodeBase64Text(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}

/** Decodes to UTF-8 text, or `null` when the bytes aren't text (offer a file download instead). */
export function decodeBase64Text(b64: string): { text: string | null; bytes: Uint8Array } {
  const bytes = base64ToBytes(b64);
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    // Control characters other than whitespace usually mean binary data.
    return { text: /[\u0000-\u0008\u000e-\u001f]/.test(text) ? null : text, bytes };
  } catch {
    return { text: null, bytes };
  }
}

// ---------- color ----------

export type Rgba = { r: number; g: number; b: number; a: number };

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
  }
  return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
}

/** Parses `#abc`, `#aabbcc`, `#aabbccdd`, `aabbcc`, `rgb()/rgba()`, `hsl()/hsla()`. */
export function parseColor(input: string): Rgba | null {
  const text = input.trim().toLowerCase();
  const hex = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (hex) {
    let h = hex[1]!;
    if (h.length <= 4) h = h.split("").map((c) => c + c).join("");
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? Math.round((parseInt(h.slice(6, 8), 16) / 255) * 100) / 100 : 1,
    };
  }
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(text);
  if (!fn) return null;
  const parts = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const num = (p: string, scale: number) => (p.endsWith("%") ? (parseFloat(p) / 100) * scale : parseFloat(p));
  const alpha = parts[3] !== undefined ? clamp(num(parts[3], 1), 0, 1) : 1;
  if (fn[1]!.startsWith("rgb")) {
    const [r, g, b] = parts.slice(0, 3).map((p) => Math.round(clamp(num(p, 255), 0, 255)));
    if ([r, g, b].some((v) => Number.isNaN(v))) return null;
    return { r: r!, g: g!, b: b!, a: alpha };
  }
  const h = ((parseFloat(parts[0]!) % 360) + 360) % 360;
  const s = clamp(parseFloat(parts[1]!) / 100, 0, 1);
  const l = clamp(parseFloat(parts[2]!) / 100, 0, 1);
  if ([h, s, l].some((v) => Number.isNaN(v))) return null;
  const [r, g, b] = hslToRgb(h, s, l);
  return { r, g, b, a: alpha };
}

export function colorFormats(c: Rgba): { label: string; value: string }[] {
  const hex = `#${[c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
  const [h, s, l] = rgbToHsl(c.r, c.g, c.b);
  const hasAlpha = c.a < 1;
  return [
    { label: "HEX", value: hasAlpha ? `${hex}${Math.round(c.a * 255).toString(16).padStart(2, "0")}` : hex },
    { label: "RGB", value: hasAlpha ? `rgba(${c.r}, ${c.g}, ${c.b}, ${c.a})` : `rgb(${c.r}, ${c.g}, ${c.b})` },
    { label: "HSL", value: hasAlpha ? `hsla(${h}, ${s}%, ${l}%, ${c.a})` : `hsl(${h}, ${s}%, ${l}%)` },
    { label: "CSS rgb()", value: `rgb(${c.r} ${c.g} ${c.b}${hasAlpha ? ` / ${c.a}` : ""})` },
  ];
}

// ---------- timestamps ----------

/** Seconds or milliseconds (13 digits) → Date. */
export function parseTimestamp(input: string): Date | null {
  const text = input.trim();
  if (/^-?\d{1,16}(\.\d+)?$/.test(text)) {
    const n = Number(text);
    const ms = Math.abs(n) >= 1e11 ? n : n * 1000;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function relativeTime(date: Date, now = Date.now()): string {
  const diff = (date.getTime() - now) / 1000;
  const abs = Math.abs(diff);
  const units: [number, Intl.RelativeTimeFormatUnit][] = [
    [60, "second"],
    [3600, "minute"],
    [86400, "hour"],
    [86400 * 30, "day"],
    [86400 * 365, "month"],
    [Infinity, "year"],
  ];
  const divisors: Record<string, number> = { second: 1, minute: 60, hour: 3600, day: 86400, month: 86400 * 30, year: 86400 * 365 };
  const unit = units.find(([limit]) => abs < limit)![1];
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(Math.round(diff / divisors[unit]!), unit);
}

// ---------- word count ----------

export type WordStats = { words: number; characters: number; charactersNoSpaces: number; sentences: number; paragraphs: number; readingMinutes: number };

export function wordStats(text: string): WordStats {
  const trimmed = text.trim();
  const words = trimmed ? (trimmed.match(/[\p{L}\p{N}][\p{L}\p{N}'’_-]*/gu) ?? []).length : 0;
  const sentences = trimmed ? (trimmed.match(/[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g) ?? []).filter((s) => /[\p{L}\p{N}]/u.test(s)).length : 0;
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const graphemes = typeof Intl !== "undefined" && "Segmenter" in Intl
    ? [...new Intl.Segmenter().segment(text)].length
    : Array.from(text).length;
  return {
    words,
    characters: graphemes,
    charactersNoSpaces: Array.from(text.replace(/\s/g, "")).length,
    sentences,
    paragraphs,
    readingMinutes: words / 238,
  };
}
