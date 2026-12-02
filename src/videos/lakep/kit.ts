import { random } from "remotion";

export const W = 1080;
export const H = 1920;
export const FPS = 30;

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x: number) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
export const glide = (u: number) => {
  const x = clamp(u);
  return x * x * x * (x * (6 * x - 15) + 10);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const R = (seed: number | string) => random(seed);

export const INK = "#17122a";
export const FONT = "Poppins, 'Arial Black', 'Liberation Sans', Arial, sans-serif";
