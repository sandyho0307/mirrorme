/**
 * components.js — 共用的畫面元件：預覽區、按鈕、滑桿、開關、輸入框等，每個函式回傳一段 HTML 字串。
 */
import { $, escapeHtml, money, toast } from "../utils.js";
import { ACC_CATS, CATEGORY_NAMES, STATUS_LABEL, WEAR_CATS } from "../config.js";

// 把一張圖畫到畫面上的 canvas
export const paintCanvas = (cv, c) => {
  if (!cv) return;
  cv.width = c.width;
  cv.height = c.height;
  cv.getContext("2d").drawImage(c, 0, 0);
};

// 顯示「處理中」遮罩與進度條
export const showBusy = (m, p) => {
  const b = $("#busy");
  if (!b) return;
  b.hidden = false;
  b.querySelector("p").textContent = m;
  b.querySelector("i").style.width = p == null ? "100%" : Math.round(p * 100) + "%";
};

// 執行一段比較久的工作，期間顯示處理中；出錯時顯示提示
export async function runWithBusy(f, m = "處理中…") {
  showBusy(m, null);
  await new Promise((r) => setTimeout(r, 40));
  try {
    return await f();
  } catch (e) {
    console.error(e);
    toast(e.message || "處理失敗，請換一張圖片再試");
  } finally {
    const b = $("#busy");
    if (b) b.hidden = true;
  }
}
// 預覽區（放圖片的大方框）
export const stageHtml = (tg = true, drag) =>
  `<div class="stage${drag ? " drag" : ""}" id="stg"><canvas id="cv" aria-label="預覽圖"></canvas>${tg ? '<button class="tg" data-a="tog">看原圖</button>' : ""}<div class="busy" id="busy" hidden><p>準備中…</p><div class="bar"><i></i></div></div></div>`;

// 上傳圖片的按鈕
export const filePickerHtml = (id, t, c = "") =>
  `<label class="btn ${c}">${t}<input type="file" id="${id}" accept="image/*"></label>`;

// 可以左右滑動的商品縮圖列
export const itemStripHtml = (l, sel, a) =>
  `<div class="strip">${l.map((i) => `<button class="it" data-a="${a}" data-v="${i.id}" aria-pressed="${i.id === sel}"><img class="th" src="${escapeHtml(i.img)}" alt="">${escapeHtml(i.name)}</button>`).join("")}<button class="it" data-go="import"><span class="th" style="display:grid;place-items:center;font-size:32px">＋</span>匯入圖片</button></div>`;

// 一排可以點選的小標籤
export const chipsHtml = (l, on, a) =>
  `<div class="chips">${l.map((x) => `<button class="chip" data-a="${a}" data-v="${escapeHtml(x)}" aria-pressed="${on(x)}">${escapeHtml(x)}</button>`).join("")}</div>`;

// 滑桿
export const sliderHtml = (id, t, a, b, v) =>
  `<label class="sl">${t}<input type="range" id="${id}" min="${a}" max="${b}" step="any" value="${v}"></label>`;

// 開關
export const switchHtml = (id, t, v) =>
  `<label class="tw">${t}<input type="checkbox" id="${id}" ${v ? "checked" : ""}></label>`;

// 輸入框
export const fieldHtml = (id, t, v, ty = "text", ph = "") =>
  `<label class="f">${t}<input id="${id}" type="${ty}" ${ty === "number" ? 'inputmode="decimal" min="0"' : ""} value="${escapeHtml(v)}" placeholder="${escapeHtml(ph)}"></label>`;

// 清單裡的一列商品
export const itemRowHtml = (i, t) =>
  `<button class="li" data-go="item" data-v="${i.id}"><img class="th" src="${escapeHtml(i.img)}" alt=""><div>${escapeHtml(i.name)}<span>${CATEGORY_NAMES[i.cat]}・${money(i.price)}</span></div><span class="tag">${t}</span></button>`;

// 這件商品該用哪個模擬頁面
export const simulatePage = (i) =>
  WEAR_CATS.includes(i.cat) ? "tryon" : ACC_CATS.includes(i.cat) ? "acc" : "room";

// 適配分析的逐項結果
export const checkRowsHtml = (r) =>
  r
    .map(
      (x) =>
        `<div class="ck"><em class="${x.s}">${STATUS_LABEL[x.s]}</em><div><b>${x.k}</b>${escapeHtml(x.t)}</div></div>`,
    )
    .join("");
