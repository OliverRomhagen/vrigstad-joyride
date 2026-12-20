export const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);
/** An angle into -π..π (rad). */
export const wrap = (a: number) => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI)); // no loop: Infinity gives NaN, not a hang
/** 0 at or before `a`, 1 at or after `b`, eased in and out between them (smoothstep). */
export const smoothstep = (a: number, b: number, x: number) => {
  const u = clamp((x - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};
