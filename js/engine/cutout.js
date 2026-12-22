/**
 * cutout.js — 【功能 02】商品去背，共有三種方式：
 * - aiRemoveBackground：AI 自動，用 U²-Net-p 模型找出畫面中的主體（預設）
 * - removeBackground：依背景色，從邊緣往內擴散，去掉顏色接近的背景
 * - extractWornGarment：有人穿著的圖，用辨識模型取出衣服
 */
import { clamp, dilateMask, getCtx, makeCanvas, maskWith } from "./canvas-utils.js";
import { clothingRegion, garmentBox } from "./try-on.js";
import { analyzePerson } from "./analyze-person.js";
import { loadCutoutModel, reportProgress } from "./models.js";

const AI_SIZE = 320; // U²-Net-p 固定吃 320×320 的圖

// AI 自動去背：模型算出每個像素「是商品」的機率，當成透明度。
// 前處理與 rembg 相同：縮成 320×320、除以最大值、再用 ImageNet 的平均與標準差正規化
export async function aiRemoveBackground(src) {
  // 本來就有透明背景的圖不用再去背（判斷方式和 removeBackground 相同）
  const a = getCtx(src).getImageData(0, 0, src.width, src.height).data;
  let tr = 0;
  for (let i = 3; i < a.length; i += 40) if (a[i] < 40) tr++;
  if (tr > (a.length / 40) * 0.05)
    return {
      cv: src,
      ok: true,
      alpha: true,
    };

  const { ort, session } = await loadCutoutModel();
  reportProgress("AI 去背中", null);
  await new Promise((r) => setTimeout(r, 40)); // 運算會佔住畫面，先讓提示文字顯示出來

  const N = AI_SIZE * AI_SIZE,
    s = makeCanvas(AI_SIZE, AI_SIZE),
    x = getCtx(s);
  x.fillStyle = "#fff";
  x.fillRect(0, 0, AI_SIZE, AI_SIZE);
  x.imageSmoothingQuality = "high";
  x.drawImage(src, 0, 0, AI_SIZE, AI_SIZE);
  const D = x.getImageData(0, 0, AI_SIZE, AI_SIZE),
    d = D.data,
    input = new Float32Array(N * 3),
    mean = [0.485, 0.456, 0.406],
    std = [0.229, 0.224, 0.225];
  let top = 1;
  for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > top) top = d[i];
  for (let p = 0; p < N; p++)
    for (let k = 0; k < 3; k++) input[k * N + p] = (d[p * 4 + k] / top - mean[k]) / std[k];

  const out = session.outputNames[0], // 第一個輸出是最終遮罩，其他是中間層
    res = await session.run(
      { [session.inputNames[0]]: new ort.Tensor("float32", input, [1, 3, AI_SIZE, AI_SIZE]) },
      [out],
    ),
    m = res[out].data;
  let lo = Infinity,
    hi = -Infinity;
  for (const v of m) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  // 機率轉透明度。兩端各收 10%，去掉背景殘留的淡影，也讓商品內部完全不透明
  const n = (p) => (m[p] - lo) / (hi - lo || 1);
  let area = 0;
  for (let p = 0; p < N; p++) {
    const v = clamp((n(p) - 0.1) / 0.8, 0, 1);
    if (v > 0.5) area++;
    d[p * 4 + 3] = v * 255;
  }
  // 顏色很淡的部分（例如刷淡的褲管）模型比較沒把握，會變成半透明。
  // 從有把握的地方往外找：相連、機率不太低、而且不在邊緣上的點，都補成不透明
  const grown = new Uint8Array(N),
    st = [],
    inner = (p) => {
      const px = p % AI_SIZE;
      return (
        n(p) > 0.12 &&
        px > 0 &&
        px < AI_SIZE - 1 &&
        p >= AI_SIZE &&
        p < N - AI_SIZE &&
        n(p - 1) > 0.12 &&
        n(p + 1) > 0.12 &&
        n(p - AI_SIZE) > 0.12 &&
        n(p + AI_SIZE) > 0.12
      );
    };
  for (let p = 0; p < N; p++)
    if (n(p) > 0.5) {
      grown[p] = 1;
      st.push(p);
    }
  while (st.length) {
    const p = st.pop(),
      px = p % AI_SIZE;
    for (const q of [px ? p - 1 : -1, px < AI_SIZE - 1 ? p + 1 : -1, p - AI_SIZE, p + AI_SIZE])
      if (q >= 0 && q < N && !grown[q] && inner(q)) {
        grown[q] = 1;
        d[q * 4 + 3] = 255;
        st.push(q);
      }
  }
  x.putImageData(D, 0, 0);

  // 遮罩放大回原圖尺寸，再裁切原圖
  const mask = makeCanvas(src.width, src.height),
    k = getCtx(mask);
  k.imageSmoothingQuality = "high";
  k.drawImage(s, 0, 0, mask.width, mask.height);
  return {
    cv: trimTransparent(maskWith(src, mask)),
    ok: hi > 0.5 && area > N * 0.01, // 模型沒把握，或幾乎什麼都沒抓到
    alpha: false,
  };
}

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

// 成對的耳環圖只取其中一隻（試戴時會自動戴到兩耳）。看不出是一對時，原圖照用
export function pickOneEarring(c) {
  const w = c.width,
    h = c.height,
    d = getCtx(c).getImageData(0, 0, w, h).data,
    id = new Int32Array(w * h),
    on = (p) => d[p * 4 + 3] > 100;
  // 1. 找出每一塊相連的部分
  let G = [];
  for (let i = 0; i < w * h; i++) {
    if (id[i] || !on(i)) continue;
    const g = { ids: [G.length + 1], n: 0, x0: w, x1: 0, y0: h, y1: 0 },
      st = [i];
    id[i] = g.ids[0];
    while (st.length) {
      const p = st.pop(),
        x = p % w,
        y = (p / w) | 0;
      g.n++;
      g.x0 = Math.min(g.x0, x);
      g.x1 = Math.max(g.x1, x);
      g.y0 = Math.min(g.y0, y);
      g.y1 = Math.max(g.y1, y);
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < w * h && !id[q] && on(q)) {
          id[q] = g.ids[0];
          st.push(q);
        }
    }
    G.push(g);
  }
  // 2. 上下排列的部分（例如耳針和墜子）屬於同一隻，合併起來；太小的雜點不看
  const total = G.reduce((s, g) => s + g.n, 0);
  G = G.filter((g) => g.n > total * 0.004).sort((a, b) => b.n - a.n);
  const E = [];
  for (const g of G) {
    const o = E.find(
      (e) =>
        Math.min(e.x1, g.x1) - Math.max(e.x0, g.x0) >= Math.min(e.x1 - e.x0, g.x1 - g.x0) * 0.5,
    );
    if (!o) E.push(g);
    else {
      o.ids.push(...g.ids);
      o.n += g.n;
      o.x0 = Math.min(o.x0, g.x0);
      o.x1 = Math.max(o.x1, g.x1);
      o.y0 = Math.min(o.y0, g.y0);
      o.y1 = Math.max(o.y1, g.y1);
    }
  }
  // 3. 最大的兩組面積與高度相近，才當成一對
  const [a, b] = E.sort((p, q) => q.n - p.n),
    ht = (g) => g.y1 - g.y0 + 1;
  if (!b || b.n < a.n * 0.55 || Math.min(ht(a), ht(b)) < Math.max(ht(a), ht(b)) * 0.6) return c;
  // 取右邊那隻：試戴時畫面右耳用原圖、左耳用左右翻轉的圖
  const keep = new Set((a.x0 + a.x1 > b.x0 + b.x1 ? a : b).ids),
    m = makeCanvas(w, h),
    x = getCtx(m),
    M = x.createImageData(w, h);
  for (let p = 0; p < w * h; p++) if (keep.has(id[p])) M.data[p * 4 + 3] = 255;
  x.putImageData(M, 0, 0);
  return trimTransparent(maskWith(c, dilateMask(m, 2))); // 外擴 2 像素，保留柔邊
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
