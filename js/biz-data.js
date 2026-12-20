/**
 * biz-data.js — 【企業端數據儀表板】把購後回饋整理成統計數字，並計算退貨成本 ROI。
 *
 * 資料來源有兩種：
 *   1. 這台裝置上真正填過的購後回饋（app.data.items 裡的 fb）
 *   2. 示範資料：用固定亂數種子產生的模擬訂單回饋，只供 demo 時有圖表可看，不是真實調查
 */
import { app } from "./state.js";
import { WEAR_CATS } from "./config.js";

// 回饋表單裡的選項（和 views/items.js 的購後回饋一致）
export const RETURN_REASONS = ["尺寸", "色差", "材質", "其他"];
export const FIT_LEVELS = ["偏小", "剛好", "偏大"];
export const NOTE_WORDS = ["刺癢", "悶熱", "太薄", "易皺"];

// 固定種子的亂數，每次產生的示範資料都一樣，報告截圖才對得起來
const seeded = (s) => () => {
  s = (s * 1664525 + 1013904223) >>> 0;
  return s / 2 ** 32;
};
// 依權重抽一個選項，例如 pick(r, { 尺寸: 5, 色差: 2 })
const pick = (r, w) => {
  const e = Object.entries(w),
    t = e.reduce((a, [, x]) => a + x, 0);
  let k = r() * t;
  for (const [v, x] of e) if ((k -= x) < 0) return v;
  return e[e.length - 1][0];
};

// 各類商品的模擬參數：訂單數 n、退貨件數依原因分配 why、合身度權重 fit。
// 整體比例對齊公開研究 Coresight Research（2023，美國服飾業者調查）：
//   退貨率 ≈ 24%（120 / 500 筆）
//   尺寸 ≈ 53%（64 筆）、色差 ≈ 16%（19 筆），合計 ≈ 69%（83 / 120 筆退貨）
//   注意：Coresight 的 69% 是「把尺寸或顏色列為首要退貨原因的受訪業者比例」（53% + 16%），
//   這裡只是借用這個比例當作近似假設，不代表實際退貨件數的分布。
// 退貨件數直接指定（不是抽籤），所以每次產生的統計數字都完全一樣。
export const DEMO_SOURCE = "Coresight Research（2023）";
const DEMO_PROFILE = {
  top: {
    n: 190,
    why: { 尺寸: 19, 色差: 8, 材質: 9, 其他: 4 },
    fit: { 偏小: 22, 剛好: 60, 偏大: 18 },
  },
  bottom: {
    n: 125,
    why: { 尺寸: 24, 色差: 3, 材質: 6, 其他: 5 },
    fit: { 偏小: 30, 剛好: 48, 偏大: 22 },
  },
  dress: {
    n: 95,
    why: { 尺寸: 17, 色差: 5, 材質: 6, 其他: 3 },
    fit: { 偏小: 26, 剛好: 50, 偏大: 24 },
  },
  ear: { n: 40, why: { 尺寸: 0, 色差: 1, 材質: 1, 其他: 1 } },
  glass: { n: 30, why: { 尺寸: 1, 色差: 1, 材質: 1, 其他: 1 } },
  furn: { n: 20, why: { 尺寸: 3, 色差: 1, 材質: 0, 其他: 0 } },
};

let demoCache;

/** 產生示範回饋（500 筆），格式和真實回饋相同：{ cat, st, why, fit, sat, note } */
export function demoFeedback() {
  if (demoCache) return demoCache;
  const r = seeded(20261219),
    out = [];
  for (const [cat, p] of Object.entries(DEMO_PROFILE)) {
    // 先排出這一類的結果：每個退貨原因各幾筆，其餘是「已收到」；再用固定亂數打散順序
    const plan = Object.entries(p.why).flatMap(([w, k]) => Array(k).fill(w));
    while (plan.length < p.n) plan.push(null);
    for (let i = plan.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [plan[i], plan[j]] = [plan[j], plan[i]];
    }
    for (const why of plan) {
      const back = why !== null,
        fit = p.fit
          ? pick(r, back && why === "尺寸" ? { 偏小: 55, 剛好: 5, 偏大: 40 } : p.fit)
          : undefined,
        sat = back
          ? pick(r, { 1: 30, 2: 40, 3: 25, 4: 5 })
          : pick(r, { 2: 5, 3: 20, 4: 45, 5: 30 }),
        note =
          back && why === "材質"
            ? pick(r, { 刺癢: 40, 悶熱: 20, 太薄: 25, 易皺: 15 })
            : r() < 0.03
              ? pick(r, { 易皺: 1, 太薄: 1 })
              : "";
      out.push({
        cat,
        st: back ? "已退貨" : "已收到",
        why: back ? why : undefined,
        fit,
        sat,
        note,
        demo: true,
      });
    }
  }
  return (demoCache = out);
}

/** 這台裝置上真正填過的回饋 */
export const realFeedback = () =>
  app.data.items.filter((i) => i.fb?.st).map((i) => ({ cat: i.cat, ...i.fb }));

/** 依目前選的資料來源（示範＋我的／只看我的）取得回饋 */
export const currentFeedback = () =>
  app.ui.bsrc === "mine" ? realFeedback() : [...demoFeedback(), ...realFeedback()];

/** 把回饋整理成儀表板需要的統計數字 */
export function summarize(l) {
  const n = l.length,
    ret = l.filter((f) => f.st === "已退貨"),
    count = (a, keys, get) => keys.map((k) => [k, a.filter((f) => get(f) === k).length]),
    sats = l.map((f) => +f.sat).filter(Boolean);
  const cats = [...new Set(l.map((f) => f.cat))];
  const byCat = cats
    .map((c) => {
      const a = l.filter((f) => f.cat === c);
      return { cat: c, n: a.length, ret: a.filter((f) => f.st === "已退貨").length };
    })
    .sort((a, b) => b.ret / b.n - a.ret / a.n);
  const fitByCat = WEAR_CATS.map((c) => ({
    cat: c,
    v: count(
      l.filter((f) => f.cat === c && f.fit),
      FIT_LEVELS,
      (f) => f.fit,
    ),
  })).filter((x) => x.v.some(([, k]) => k));
  const words = NOTE_WORDS.map((w) => [w, l.filter((f) => (f.note || "").includes(w)).length]).sort(
    (a, b) => b[1] - a[1],
  );
  const reasons = count(ret, RETURN_REASONS, (f) => f.why || "其他");
  return {
    n,
    ret: ret.length,
    rate: n ? ret.length / n : 0,
    sat: sats.length ? sats.reduce((a, b) => a + b, 0) / sats.length : 0,
    reasons,
    // 尺寸與色差是「看得到、量得到」的原因，試穿模擬與適配分析能直接改善
    visualShare: ret.length
      ? reasons.filter(([k]) => k === "尺寸" || k === "色差").reduce((a, [, x]) => a + x, 0) /
        ret.length
      : 0,
    byCat,
    fitByCat,
    words,
  };
}

/** 退貨成本 ROI 的預設假設（企劃書暫定值，可在畫面上修改） */
export const defaultRoi = () => ({
  orders: 10000, // 每月訂單數
  cost: 180, // 每筆退貨的處理成本（NT$）：逆物流、檢查、重新上架
  cut: 20, // 導入後「尺寸＋色差」退貨可減少的比例（%）
  fee: 15000, // MirrorMe 企業方案月費（NT$）：以公開研究數字試算後採較保守的定價
});

/** 依退貨率、可改善占比與假設值計算 ROI */
export function calcRoi(s, a) {
  const returns = a.orders * s.rate,
    saved = returns * s.visualShare * (a.cut / 100),
    money = saved * a.cost;
  return { returns, saved, money, net: money - a.fee, roi: a.fee ? (money - a.fee) / a.fee : 0 };
}
