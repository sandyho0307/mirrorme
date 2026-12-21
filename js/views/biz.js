/**
 * biz.js — 【企業端數據儀表板】把購後回饋整理成圖表：退貨原因、合身度、各類商品退貨率，
 * 以及導入 MirrorMe 後的退貨成本 ROI 試算。給品牌／電商（B2B 客戶）看的畫面。
 */
import { app } from "../state.js";
import { CATEGORY_NAMES } from "../config.js";
import {
  calcRoi,
  currentFeedback,
  defaultRoi,
  DEMO_SOURCE,
  FIT_LEVELS,
  realFeedback,
  summarize,
} from "../biz-data.js";
import { escapeHtml } from "../utils.js";

const pct = (x) => (x * 100).toFixed(x > 0 && x < 0.1 ? 1 : 0) + "%";
const nt = (x) => (x < 0 ? "−" : "") + "NT$" + Math.abs(Math.round(x)).toLocaleString("en-US");

// 橫條圖：l = [[名稱, 數值, 顯示文字]]，最長的一條佔滿寬度
const barsHtml = (l, tip) => {
  const m = Math.max(...l.map((x) => x[1]), 1e-9);
  return `<div class="bars">${l
    .map(
      ([k, v, t]) =>
        `<div class="bar-row" title="${escapeHtml(tip(k, v))}"><span>${escapeHtml(k)}</span><div class="bar-track"><i style="width:${Math.max((v / m) * 100, v ? 2 : 0)}%"></i></div><b>${t}</b></div>`,
    )
    .join("")}</div>`;
};

// 合身度 100% 堆疊條：偏小（暖色）／剛好（中性灰）／偏大（冷色）
const fitHtml = (rows) =>
  `<div class="legend">${FIT_LEVELS.map((k, j) => `<span><i class="fit${j}"></i>${k}</span>`).join("")}</div>${rows
    .map(({ cat, v }) => {
      const t = v.reduce((a, [, x]) => a + x, 0);
      return `<div class="bar-row"><span>${CATEGORY_NAMES[cat]}</span><div class="stack">${v
        .map(([k, x], j) =>
          x
            ? `<i class="fit${j}" style="flex:${x}" title="${CATEGORY_NAMES[cat]}・${k}：${x} 筆（${pct(x / t)}）">${x / t >= 0.12 ? pct(x / t) : ""}</i>`
            : "",
        )
        .join("")}</div><b>${t} 筆</b></div>`;
    })
    .join("")}`;

// 樣本太少的提醒：回饋少於 MIN_SAMPLE 筆時，百分比和 ROI 很容易出現極端值（例如 1 筆退貨就是 100%）
const MIN_SAMPLE = 30;
const fewHtml = (n) =>
  n && n < MIN_SAMPLE
    ? `<p class="note warn">目前只有 ${n} 筆回饋，樣本數太少，下方的百分比與 ROI 僅供參考（建議至少 ${MIN_SAMPLE} 筆）。</p>`
    : "";

// 數字卡
const tile = (k, v, s = "") =>
  `<div class="kpi"><span>${k}</span><b>${v}</b>${s ? `<small>${s}</small>` : ""}</div>`;

/** ROI 試算結果（輸入框每改一次就只更新這一塊） */
export const roiHtml = () => {
  const s = summarize(currentFeedback()),
    a = (app.ui.roi ??= defaultRoi()),
    r = calcRoi(s, a);
  let k;
  return `<div class="kpis">${tile("每月退貨件數", Math.round(r.returns).toLocaleString("en-US"), `退貨率 ${pct(s.rate)}`)}${tile("可避免的退貨", Math.round(r.saved).toLocaleString("en-US") + " 件", `尺寸＋色差占 ${pct(s.visualShare)} × 可減少 ${a.cut}%`)}${tile("每月省下成本", nt(r.money))}${tile("ROI", r.money ? pct(r.roi) : "—", `淨效益 ${nt(r.net)}／月`)}</div>
 <div class="vd"><b>${r.net >= 0 ? `每投入 NT$1，約省下 NT$${(r.money / a.fee).toFixed(1)}` : "目前假設下還不划算"}</b><p>${r.net >= 0 ? "以退貨處理成本計算，尚未計入少退貨帶來的營收保留與顧客回購。" : (k = s.rate * s.visualShare * (a.cut / 100) * a.cost) > 0 ? `每月訂單需達約 ${Math.ceil(a.fee / k).toLocaleString("en-US")} 筆才打平。` : "需要先有退貨資料（或調整假設值）才能試算。"}</p></div>`;
};

export const BIZ_VIEWS = {
  biz: () => {
    const src = (app.ui.bsrc ??= "all"),
      mine = realFeedback().length,
      l = currentFeedback(),
      s = summarize(l),
      a = (app.ui.roi ??= defaultRoi()),
      f = (id, t, v, u) =>
        `<label class="f">${t}<input id="r_${id}" type="number" inputmode="decimal" min="0" value="${v}"${u ? ` aria-describedby="u_${id}"` : ""}></label>`;
    return `<h1>企業端數據儀表板</h1><p class="sub">給品牌與電商看的購後回饋分析：哪些商品最常被退、為什麼退，以及導入試穿模擬能省多少。</p>
 <div class="tabs"><button data-a="bsrc" data-v="all" aria-pressed="${src === "all"}">示範資料＋真實回饋</button><button data-a="bsrc" data-v="mine" aria-pressed="${src === "mine"}">只看真實回饋（${mine}）</button></div>
 ${src === "all" ? `<p class="note">示範資料為 500 筆模擬訂單回饋，退貨率（約 24%）與尺寸＋色差占比（約 69%）依 ${DEMO_SOURCE}公開調查設定，用於展示，不是真實調查。</p>` : ""}
 ${fewHtml(s.n)}
 ${
   !s.n
     ? '<p style="margin-top:16px">還沒有真實的購後回饋。消費者在 APP 按「我買了」填寫回饋後，這裡就會出現統計。</p>'
     : `<div class="kpis">${tile("回饋筆數", s.n.toLocaleString("en-US"))}${tile("退貨率", pct(s.rate), `${s.ret} 筆退貨`)}${tile("平均滿意度", s.sat ? s.sat.toFixed(1) + " / 5" : "—")}${tile("尺寸＋色差退貨", s.ret ? pct(s.visualShare) : "—", "試穿模擬可改善")}</div>
 <h2>退貨原因分布</h2>${
   s.ret
     ? barsHtml(
         s.reasons.map(([k, v]) => [k, v, `${v} 筆・${pct(v / s.ret)}`]),
         (k, v) => `${k}：${v} 筆，占退貨 ${pct(v / s.ret)}`,
       )
     : '<p class="note">目前沒有退貨紀錄。</p>'
 }
 <h2>各類商品退貨率</h2>${barsHtml(
   s.byCat.map((c) => [CATEGORY_NAMES[c.cat], c.ret / c.n, pct(c.ret / c.n)]),
   (k, v) => {
     const c = s.byCat.find((x) => CATEGORY_NAMES[x.cat] === k);
     return `${k}：${c.ret} / ${c.n} 筆退貨（${pct(v)}）`;
   },
 )}
 <p class="note">${s.byCat[0] ? `退貨率最高的是「${CATEGORY_NAMES[s.byCat[0].cat]}」，可優先導入試穿模擬與尺寸建議。` : ""}</p>
 ${s.fitByCat.length ? `<h2>合身度統計（服飾）</h2>${fitHtml(s.fitByCat)}<p class="note">「偏小／偏大」越多，代表尺寸表或版型說明越需要改善。</p>` : ""}
 ${
   s.words.some(([, v]) => v)
     ? `<h2>回饋中提到的材質問題</h2>${barsHtml(
         s.words.filter(([, v]) => v).map(([k, v]) => [k, v, v + " 次"]),
         (k, v) => `補充說明提到「${k}」${v} 次`,
       )}`
     : ""
 }`
 }
 <h2>退貨成本 ROI 試算</h2>${fewHtml(s.n)}<p class="note">退貨率與「尺寸＋色差」占比取自上方資料；下面四項是假設值，可依品牌實際情況修改。</p>
 <div class="col"><div class="row">${f("orders", "每月訂單數", a.orders)}${f("cost", "每筆退貨成本（NT$）", a.cost)}</div><div class="row">${f("cut", "可減少退貨比例（%）", a.cut)}${f("fee", "企業方案月費（NT$）", a.fee)}</div></div>
 <div id="roi">${roiHtml()}</div>
 <p class="note">公式：每月訂單 × 退貨率 × 尺寸＋色差占比 × 可減少比例 × 每筆退貨成本 = 每月省下成本；ROI =（省下成本 − 月費）÷ 月費。</p>`;
  },
};
