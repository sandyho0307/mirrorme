/**
 * makeup.js — 【功能 11】造型參考：換唇色、髮色。做法是保留原本的明暗，只換顏色，看起來比較自然。
 */
import { clamp, getCtx, luminance, makeCanvas, tracePath } from "./canvas-utils.js";

// 在遮罩範圍內換成新顏色，但保留原本每個像素的明暗
export function recolorKeepShading(
  cv,
  mask,
  rgb,
  k = 1,
  g = 0.75,
  x0 = 0,
  y0 = 0,
  x1 = cv.width,
  y1 = cv.height,
  lift = 0,
) {
  x0 = clamp(Math.floor(x0), 0, cv.width - 1);
  y0 = clamp(Math.floor(y0), 0, cv.height - 1);
  x1 = clamp(Math.ceil(x1), x0 + 1, cv.width);
  y1 = clamp(Math.ceil(y1), y0 + 1, cv.height);
  const w = x1 - x0,
    h = y1 - y0,
    x = getCtx(cv),
    D = x.getImageData(x0, y0, w, h),
    d = D.data,
    m = getCtx(mask).getImageData(x0, y0, w, h).data;
  let s = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 4)
    if (m[i + 3] > 170) {
      s += luminance(d[i], d[i + 1], d[i + 2]);
      n++;
    }
  if (!n) return;
  const Lm = Math.max(14, s / n);
  for (let i = 0; i < d.length; i += 4) {
    const a = (m[i + 3] / 255) * k;
    if (a < 0.02) continue;
    const L = luminance(d[i], d[i + 1], d[i + 2]),
      t = clamp(Math.pow((L + 6) / (Lm + 6), g), 0.3, 1.75),
      hi = Math.max(0, L - Lm * 1.9) * 0.35 + lift;
    for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * (1 - a) + clamp(rgb[c] * t + hi, 0, 255) * a;
  }
  x.putImageData(D, x0, y0);
}

// 套用髮色與唇色
export function applyLook(A, c, lk) {
  if (lk?.hair && A.hair) {
    recolorKeepShading(c, A.hair, lk.hair, 0.2 + 0.75 * (lk.k ?? 0.8), 0.62);
  }
  if (lk?.lip && A.lipO) {
    const m = makeCanvas(A.w, A.h),
      x = getCtx(m),
      xs = A.lipO.map((p) => p.x),
      ys = A.lipO.map((p) => p.y),
      pd = A.fw * 0.04;
    x.beginPath();
    tracePath(x, A.lipO);
    tracePath(x, A.lipI);
    x.lineJoin = "round";
    x.fill("evenodd");
    const sm = makeCanvas(A.w, A.h),
      y = getCtx(sm),
      e = Math.max(0.6, A.fw * 0.006);
    for (const [a, b] of [
      [0, 0],
      [e, 0],
      [-e, 0],
      [0, e],
      [0, -e],
      [e, e],
      [-e, -e],
    ]) {
      y.globalAlpha = 0.3;
      y.drawImage(m, a, b);
    }
    recolorKeepShading(
      c,
      sm,
      lk.lip,
      0.15 + 0.7 * (lk.k ?? 0.8),
      0.9,
      Math.min(...xs) - pd,
      Math.min(...ys) - pd,
      Math.max(...xs) + pd,
      Math.max(...ys) + pd,
    );
  }
  return c;
}
