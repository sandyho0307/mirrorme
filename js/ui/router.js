/**
 * router.js — 換頁：決定現在顯示哪一頁、更新上方標題列與下方分頁列。
 */
import { $ } from "../utils.js";
import { app, findItem } from "../state.js";
import { VIEWS } from "../views/index.js";
import { runWithBusy } from "./components.js";
import { drawPreview, redraw } from "./preview.js";

// 下方分頁列的圖示
export const NAV_ICONS = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  tryon: '<path d="M9 4c1 2 5 2 6 0l5 3-2 4-2-1v10H8V10l-2 1-2-4z"/>',
  saved: '<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>',
  twin: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  me: '<path d="M5 7h14M5 12h14M5 17h14"/>',
};

// 每一頁屬於下方哪一個分頁（用來標示目前分頁）
export const PAGE_TAB = {
  home: "home",
  import: "tryon",
  tryon: "tryon",
  style: "tryon",
  acc: "tryon",
  room: "tryon",
  item: "saved",
  edit: "saved",
  compare: "saved",
  saved: "saved",
  fb: "saved",
  twin: "twin",
  appear: "twin",
  prefs: "twin",
  log: "twin",
  ask: "twin",
  biz: "me",
};

// 重新產生目前頁面的內容。keep = true 時保留捲動位置
export function renderPage(keep) {
  const m = $("#mn"),
    y = m.scrollTop,
    x = keep && m.querySelector(".strip")?.scrollLeft;
  app.showOriginal = false;
  m.innerHTML = VIEWS[app.page]();
  m.scrollTop = keep ? y : 0;
  if (x) m.querySelector(".strip").scrollLeft = x;
  const biz = app.mode === "biz";
  $("#hd").innerHTML = biz
    ? "<b>MirrorMe</b><small>企業端</small>"
    : `${app.backStack.length && app.page !== "home" ? '<button data-a="back" aria-label="返回">‹</button>' : ""}<b>MirrorMe</b><small>${app.photo || app.data.person ? "使用我的照片" : "示範人像"}</small>`;
  // 企業端只有儀表板一頁，不顯示消費者的分頁列
  $("#nv").hidden = app.page === "consent" || biz;
  $("#nv").innerHTML = [
    ["home", "首頁"],
    ["tryon", "模擬"],
    ["saved", "收藏"],
    ["twin", "分身"],
    ["me", "我的"],
  ]
    .map(
      ([k, t]) =>
        `<button data-go="${k}" data-tab="1" ${(PAGE_TAB[app.page] || "me") === k ? 'aria-current="page"' : ""}><svg viewBox="0 0 24 24" aria-hidden="true">${NAV_ICONS[k]}</svg>${t}</button>`,
    )
    .join("");
  const heavy =
    app.data.person &&
    !app.photo &&
    ["tryon", "style", "acc", "item", "compare", "twin"].includes(app.page);
  if (heavy) runWithBusy(drawPreview, "分析照片…");
  else redraw();
}

// 回到上一頁
export function goBack() {
  const h = app.backStack.pop() || ["home"];
  app.page = h[0];
  app.pageArg = h[1];
  renderPage();
}

// 換到某一頁。v 是參數（通常是商品 id），tab = true 表示從下方分頁進入
export function goTo(r, v, tab) {
  if (tab) app.backStack = [];
  else if (app.page !== r) app.backStack.push([app.page, app.pageArg]);
  app.page = r;
  app.pageArg = v;
  if (v && r === "tryon") {
    app.ui.g = v;
    app.ui.ad = null;
  }
  if (v && r === "acc") {
    const i = findItem(v);
    app.ui.ak = i.cat;
    app.data.acc[i.cat] = {
      id: v,
      adj: {},
    };
  }
  if (v && r === "room") app.ui.f = v;
  if (r === "fb") app.ui.fb = {};
  if (r === "ask") app.ui.ai = v || app.ui.ai;
  if (r === "style" || r === "acc") app.ui.full = false;
  renderPage();
}
