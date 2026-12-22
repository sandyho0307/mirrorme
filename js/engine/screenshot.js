/**
 * screenshot.js — 【功能 02】整頁商品截圖：找出截圖裡的商品照片區塊，只拿那一塊去背，
 * 價格、標題、按鈕才不會被 AI 當成商品。
 *
 * 做法（XY 切割）：先找出頁面底色，再沿著整排或整欄都是底色的空白處，把頁面一層層切開。
 * 文字會被切成許多扁平、稀疏的小塊；商品照片則是一大塊實心的區域。
 */
import { getCtx, makeCanvas } from "./canvas-utils.js";

const SIZE = 240; // 縮到寬 240 像素來分析，夠快也夠準

// 找出商品照片區塊，回傳原圖座標 { x, y, w, h }；看起來不是截圖、或找不到時回傳 null
export function findProductRegion(src) {
  const k = SIZE / src.width,
    W = SIZE,
    H = Math.max(1, Math.round(src.height * k)),
    c = makeCanvas(W, H),
    x = getCtx(c);
  x.drawImage(src, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;

  // 1. 頁面底色：四邊最常出現的顏色
  const count = {};
  let bg = 0,
    most = 0;
  const vote = (p) => {
    const q = ((d[p * 4] >> 4) << 8) | ((d[p * 4 + 1] >> 4) << 4) | (d[p * 4 + 2] >> 4);
    if ((count[q] = (count[q] || 0) + 1) > most) {
      most = count[q];
      bg = p;
    }
  };
  for (let i = 0; i < W; i++) vote(i), vote((H - 1) * W + i);
  for (let j = 0; j < H; j++) vote(j * W), vote(j * W + W - 1);
  const [R, G, B] = [d[bg * 4], d[bg * 4 + 1], d[bg * 4 + 2]];

  // 2. 每個點是不是「有東西」（和底色差很多）
  const on = new Uint8Array(W * H);
  for (let p = 0; p < W * H; p++)
    on[p] = Math.abs(d[p * 4] - R) + Math.abs(d[p * 4 + 1] - G) + Math.abs(d[p * 4 + 2] - B) > 30;

  // 3. 遞迴切割：在區塊內找整排（或整欄）都空白的縫隙，切成更小的區塊
  const leaves = [];
  const cut = (x0, y0, x1, y1, depth) => {
    // 先縮到剛好包住有東西的範圍
    const rowOn = (y) => {
        let n = 0;
        for (let i = x0; i < x1; i++) n += on[y * W + i];
        return n > 1; // 允許 1 個雜點
      },
      colOn = (i) => {
        let n = 0;
        for (let y = y0; y < y1; y++) n += on[y * W + i];
        return n > 1;
      };
    while (y0 < y1 && !rowOn(y0)) y0++;
    while (y1 > y0 && !rowOn(y1 - 1)) y1--;
    while (x0 < x1 && !colOn(x0)) x0++;
    while (x1 > x0 && !colOn(x1 - 1)) x1--;
    if (x1 - x0 < 3 || y1 - y0 < 3) return;
    if (depth < 6) {
      // 找最寬的空白縫（至少 2 像素）：先橫切，再直切
      for (const [a0, a1, isOn, split] of [
        [y0, y1, rowOn, (m) => [cut(x0, y0, x1, m, depth + 1), cut(x0, m, x1, y1, depth + 1)]],
        [x0, x1, colOn, (m) => [cut(x0, y0, m, y1, depth + 1), cut(m, y0, x1, y1, depth + 1)]],
      ]) {
        let best = 0,
          at = 0,
          run = 0;
        for (let i = a0; i < a1; i++) {
          run = isOn(i) ? 0 : run + 1;
          if (run > best) {
            best = run;
            at = i - ((run / 2) | 0);
          }
        }
        if (best >= 2) return split(at);
      }
    }
    let n = 0;
    for (let y = y0; y < y1; y++) for (let i = x0; i < x1; i++) n += on[y * W + i];
    leaves.push({ x0, y0, x1, y1, fill: n / ((x1 - x0) * (y1 - y0)) });
  };
  cut(0, 0, W, H, 0);

  // 4. 合併：白底上的一對耳環這類商品，中間的空白會被切成兩塊，要先併回同一塊。
  //    兩個實心區塊上下範圍重疊 70% 以上、左右相距不到畫面寬 10%，就合併，直到不能再併
  const area = (b) => (b.x1 - b.x0) * (b.y1 - b.y0),
    solid = (b) => b.fill >= 0.3 && b.y1 - b.y0 >= H * 0.08,
    near = (a, b) =>
      Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) >=
        Math.min(a.y1 - a.y0, b.y1 - b.y0) * 0.7 &&
      Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) <= W * 0.1;
  let blocks = leaves.map((b) => ({ ...b, parts: [b] }));
  for (let merged = true; merged; ) {
    merged = false;
    for (let i = 0; i < blocks.length && !merged; i++)
      for (let j = i + 1; j < blocks.length && !merged; j++) {
        const a = blocks[i],
          b = blocks[j];
        if (!solid(a) || !solid(b) || !near(a, b)) continue;
        const m = {
          x0: Math.min(a.x0, b.x0),
          y0: Math.min(a.y0, b.y0),
          x1: Math.max(a.x1, b.x1),
          y1: Math.max(a.y1, b.y1),
          parts: [...a.parts, ...b.parts],
        };
        let n = 0;
        for (let y = m.y0; y < m.y1; y++) for (let i = m.x0; i < m.x1; i++) n += on[y * W + i];
        m.fill = n / area(m);
        blocks = blocks.filter((x) => x !== a && x !== b).concat(m);
        merged = true;
      }
  }

  // 5. 挑商品照片：夠大、夠實心（文字只有筆畫，很稀疏）。
  //    分數 = 面積 ×（1 − 0.6 × 中心高度 ÷ 畫面高度），商品照通常在上方，越下面分數越低
  const score = (b) => area(b) * (1 - (0.6 * (b.y0 + b.y1)) / 2 / H),
    photo = blocks
      .filter((b) => b.x1 - b.x0 >= W * 0.25 && b.y1 - b.y0 >= H * 0.12 && b.fill >= 0.3)
      .sort((a, b) => score(b) - score(a))[0];
  // 要明顯比整張圖小、旁邊也還有其他內容，才當成截圖；否則就是一般商品照，用整張圖
  if (!photo || area(photo) > W * H * 0.8 || leaves.length < 3) return null;

  // 6. 往外留一點邊（AI 去背需要一點背景），但不要碰到旁邊的文字或按鈕
  let { x0, y0, x1, y1 } = photo;
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
  x0 = Math.max(0, x0 - pad);
  y0 = Math.max(0, y0 - pad);
  x1 = Math.min(W, x1 + pad);
  y1 = Math.min(H, y1 + pad);
  for (const b of leaves) {
    if (photo.parts.includes(b) || b.x1 <= x0 || b.x0 >= x1 || b.y1 <= y0 || b.y0 >= y1) continue;
    if (b.y1 <= photo.y0) y0 = Math.max(y0, b.y1);
    else if (b.y0 >= photo.y1) y1 = Math.min(y1, b.y0);
    else if (b.x1 <= photo.x0) x0 = Math.max(x0, b.x1);
    else if (b.x0 >= photo.x1) x1 = Math.min(x1, b.x0);
  }
  return { x: x0 / k, y: y0 / k, w: (x1 - x0) / k, h: (y1 - y0) / k };
}

// 依區塊裁出原圖
export function cropRegion(src, r) {
  const c = makeCanvas(r.w, r.h);
  getCtx(c).drawImage(src, -r.x, -r.y);
  return c;
}
