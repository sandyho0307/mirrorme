/**
 * cutout.js — 【功能 02】商品去背：平拍圖用「從邊緣往內擴散」去掉背景；有人穿著的圖用辨識模型取出衣服。
 */
import { getCtx, makeCanvas, maskWith } from "./canvas-utils.js";
import { clothingRegion, garmentBox } from "./try-on.js";
import { analyzePerson } from "./analyze-person.js";

// 平拍商品圖去背：從四邊取背景色，往內擴散，顏色接近的都去掉
export function removeBackground(src, tol = 26) {
  const c = makeCanvas(src.width, src.height),
    x = getCtx(c);
  x.drawImage(src, 0, 0);
  const w = c.width,
    h = c.height,
    D = x.getImageData(0, 0, w, h),
    d = D.data;
  let tr = 0;
  for (let i = 3; i < d.length; i += 40) if (d[i] < 40) tr++;
  if (tr > (d.length / 40) * 0.05)
    return {
      cv: c,
      ok: true,
      alpha: true,
    };
  const E = [];
  for (let i = 0; i < w; i += 3) E.push(i, (h - 1) * w + i);
  for (let j = 0; j < h; j += 3) E.push(j * w, j * w + w - 1);
  const md = (k) => {
      const a = E.map((p) => d[p * 4 + k]).sort((p, q) => p - q);
      return a[a.length >> 1];
    },
    bg = [md(0), md(1), md(2)];
  const dist = (p, r) =>
    Math.hypot((d[p * 4] - r[0]) * 0.8, d[p * 4 + 1] - r[1], (d[p * 4 + 2] - r[2]) * 0.7);
  const off = E.filter((p) => dist(p, bg) > tol * 1.7).length / E.length,
    vis = new Uint8Array(w * h),
    st = [];
  for (const p of E)
    if (!vis[p] && dist(p, bg) < tol * 1.5) {
      vis[p] = 1;
      st.push(p);
    }
  while (st.length) {
    const p = st.pop(),
      px = p % w,
      r = [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]];
    for (const q of [px ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w]) {
      if (q < 0 || q >= w * h || vis[q]) continue;
      if (dist(q, bg) < tol * 1.25 && dist(q, r) < tol * 0.42 + 3) {
        vis[q] = 1;
        st.push(q);
      }
    }
  }
  for (let p = 0; p < w * h; p++) {
    if (vis[p]) {
      d[p * 4 + 3] = 0;
      continue;
    }
    const px = p % w,
      py = (p / w) | 0;
    if (px && px < w - 1 && py && py < h - 1) {
      const n = vis[p - 1] + vis[p + 1] + vis[p - w] + vis[p + w];
      if (n) d[p * 4 + 3] = n > 2 ? 0 : n > 1 ? 110 : 185;
    }
  }
  x.putImageData(D, 0, 0);
  return {
    cv: trimTransparent(c),
    ok: off < 0.35,
    alpha: false,
  };
}

// 裁掉四周透明的部分
export function trimTransparent(c) {
  const b = garmentBox(c),
    p = 4,
    o = makeCanvas(b.w + p * 2, b.h + p * 2);
  getCtx(o).drawImage(c, p - b.x, p - b.y);
  return o;
}

// 有人穿著的商品圖：用辨識模型找出衣服範圍
export async function extractWornGarment(cv, kind) {
  const A = await analyzePerson(cv, {
      body: true,
      face: false,
    }),
    m = clothingRegion(A, kind);
  const c = maskWith(cv, m);
  return {
    cv: trimTransparent(c),
    ok: !!A.pose,
  };
}
