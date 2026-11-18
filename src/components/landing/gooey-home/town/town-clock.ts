/**
 * **Purpose:** The town's clock look: sky colours, the night tint and how dark it is, for any time of day
 * (0 = midnight, 0.5 = noon). Sunrise and sunset warm the sky and the tint. Pure maths, no DOM.
 */

type RGB = [number, number, number];
const hex = (h: string): RGB => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c: RGB) => `rgb(${c.map((v) => Math.round(v)).join(" ")})`;
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const DAY = { top: hex("#4fa8ff"), mid: hex("#a3d8ff"), low: hex("#e6f6ff") };
const DUSK = { top: hex("#3c4f9e"), mid: hex("#e2879c"), low: hex("#ffc27a") };
const NIGHT = { top: hex("#03061a"), mid: hex("#0b1440"), low: hex("#1d2563") };
const WHITE = hex("#ffffff");
const NIGHT_TINT = hex("#3a4a92");
const DUSK_TINT = hex("#ffc6a8");

export function dayLook(t: number) {
  const elev = -Math.cos(t * Math.PI * 2); // -1 midnight, 1 noon
  const day = smooth(-0.12, 0.3, elev);
  const dusk = Math.exp(-(((elev - 0.02) / 0.16) ** 2));
  // The night tint (multiply) darkens the sky too, so the sky itself only moves between day and dusk;
  // a little of the night palette keeps the deep blue at midnight.
  const pick = (k: "top" | "mid" | "low") => css(mix(mix(DAY[k], NIGHT[k], (1 - day) * 0.35), DUSK[k], dusk * 0.85));
  const night = 1 - day;
  const tint = mix(mix(WHITE, NIGHT_TINT, night * 0.85), DUSK_TINT, dusk * 0.45 * day + dusk * 0.2);
  return { skyTop: pick("top"), skyMid: pick("mid"), skyLow: pick("low"), tint: css(tint), night };
}
