/**
 * twin.js — 【功能 07、08、09】數位分身：分身首頁、外觀、偏好與預算、學習紀錄、問我的分身。
 */
import { app, findItem } from "../state.js";
import { escapeHtml, money } from "../utils.js";
import {
  chipsHtml,
  fieldHtml,
  filePickerHtml,
  itemStripHtml,
  switchHtml,
} from "../ui/components.js";
import { COLOR_TAGS, FIT_TYPES, STYLES } from "../config.js";

// 分身資料完整度：填了幾成的欄位（不是準確率）
export const twinCompleteness = () => {
  const u = app.data.user,
    p = app.data.prefs,
    a = [
      u.h,
      u.bust,
      u.waist,
      u.hip,
      u.fit,
      app.data.person,
      p.styles.length,
      p.colors.length,
      app.data.room,
      app.data.items.some((i) => !i.sample && i.status === "own"),
    ];
  return Math.round((a.filter(Boolean).length / a.length) * 100);
};

export const TWIN_VIEWS = {
  // 我的分身（畫面 13）
  twin: () => `<h1>我的分身</h1><p class="sub">你的尺寸、喜好與空間，都可以自己修改。</p><div class="stage"><canvas id="cv" aria-label="分身預覽"></canvas><div class="busy" id="busy" hidden><p></p><div class="bar"><i></i></div></div></div><p style="display:flex;justify-content:space-between;margin:12px 0 4px"><b>資料完整度</b>${twinCompleteness()}%</p><div class="bar" style="width:100%"><i style="width:${twinCompleteness()}%"></i></div><p class="note">代表填了多少欄位，不代表準確率。</p>
 <div class="four"><button data-go="appear">外觀<span>${app.data.user.h ? app.data.user.h + " 公分" : "尚未填寫"}</span></button><button data-go="room">空間<span>${escapeHtml(app.data.space.name)}</span></button><button data-go="prefs">偏好<span>${escapeHtml(app.data.prefs.styles.join("、") || "尚未設定")}</span></button><button data-go="prefs">預算<span>服飾 ${money(app.data.prefs.budget.wear)}</span></button></div>
 <div class="col"><button class="btn s" data-go="log">學習紀錄${app.data.logs.filter((l) => l.st === "new").length ? `（${app.data.logs.filter((l) => l.st === "new").length} 筆待確認）` : ""}</button><button class="btn p" data-go="ask">問我的分身</button></div>`,
  // 外觀分身（畫面 14）
  appear: () => {
    const u = app.data.user;
    return `<h1>外觀分身</h1><p class="sub">尺寸請自己量，系統不會從照片推測。</p>${app.data.person ? `<img class="th" style="aspect-ratio:4/3;margin-top:12px" src="${escapeHtml(app.data.person)}" alt="我的照片">` : ""}<div class="row" style="margin-top:10px">${filePickerHtml("fp", app.data.person ? "更新照片" : "上傳照片")}<button class="btn d" data-a="pdel" ${app.data.person ? "" : "disabled"}>刪除照片</button></div><div class="busy" id="busy" hidden style="position:static"><p></p><div class="bar"><i></i></div></div><h2>身形尺寸（公分，皆可不填）</h2><div class="row">${fieldHtml("u_h", "身高", u.h, "number")}${fieldHtml("u_bust", "胸圍", u.bust, "number")}${fieldHtml("u_waist", "腰圍", u.waist, "number")}${fieldHtml("u_hip", "臀圍", u.hip, "number")}</div><h2>喜歡的版型</h2>${chipsHtml(FIT_TYPES, (x) => u.fit === x, "ufit")}<div class="col"><button class="btn p" data-a="usave">儲存外觀資料</button></div>`;
  },
  // 偏好與預算（畫面 16）
  prefs: () => {
    const p = app.data.prefs;
    return `<h1>偏好與預算</h1><h2>喜歡的風格</h2>${chipsHtml(STYLES, (x) => p.styles.includes(x), "pst")}<h2>喜歡的色系</h2>${chipsHtml(COLOR_TAGS, (x) => p.colors.includes(x), "pco")}<h2>不喜歡的材質感受</h2>${chipsHtml(["刺癢", "悶熱", "太薄", "易皺", "羊毛", "聚酯纖維"], (x) => p.dis.includes(x), "pdi")}<h2>單件預算（NT$）</h2><div class="row">${fieldHtml("b_wear", "服飾", p.budget.wear, "number")}${fieldHtml("b_acc", "配件", p.budget.acc, "number")}${fieldHtml("b_furn", "家具", p.budget.furn, "number")}${fieldHtml("b_app", "家電", p.budget.app, "number")}</div>${switchHtml("prem", "提醒我已有相似商品", p.remind)}<div class="col"><button class="btn p" data-a="psave">儲存設定</button></div>`;
  },
  // 學習紀錄（畫面 18）
  log: () =>
    `<h1>學習紀錄</h1><p class="sub">系統從你的操作整理出這些，確認後才會用在建議裡。</p>${app.data.consent.learn ? "" : '<p style="margin-top:12px">偏好學習目前關閉。</p><button class="btn s" data-a="lon">開啟偏好學習</button>'}<div class="list" style="margin-top:12px">${
      app.data.logs
        .filter((l) => l.st !== "off")
        .map(
          (l) =>
            `<div class="say" style="margin:0;border-radius:16px"><b>${escapeHtml(l.text)}</b>\n<span class="note">${escapeHtml(l.src)}・${l.st === "ok" ? "已採用" : "待你確認"}</span><div class="row" style="margin-top:8px">${l.st === "ok" ? "" : `<button class="btn" data-a="lok" data-v="${l.id}">確認</button>`}<button class="btn d" data-a="ldel" data-v="${l.id}">${l.st === "ok" ? "刪除" : "不是這樣"}</button></div></div>`,
        )
        .join("") ||
      (app.data.consent.learn
        ? "<p>還沒有紀錄。試穿後按「喜歡」，或填寫購後回饋就會出現。</p>"
        : "")
    }</div>`,
  // 問我的分身（畫面 17）
  ask: () => {
    const i = findItem((app.ui.ai ??= app.pageArg || app.data.items[0]?.id)) || app.data.items[0];
    return `<h1>問我的分身</h1><p class="sub">依你的資料用固定規則回答，不會傳到外部 AI。</p>${itemStripHtml(
      app.data.items.filter((x) => x.status !== "own"),
      i?.id,
      "aisel",
    )}<div id="chat">${(app.ui.chat || []).map((c) => `<div class="say ${c.me ? "me" : ""}">${escapeHtml(c.t)}</div>`).join("")}</div><div class="chips" style="margin-top:14px">${["我該買嗎？", "我有類似的嗎？", "尺寸適合嗎？", "可以怎麼搭？"].map((x) => `<button class="chip" data-a="ask" data-v="${x}">${x}</button>`).join("")}</div><form id="af" class="col"><input id="aq" placeholder="輸入問題" aria-label="輸入問題"><button class="btn p">送出問題</button></form>`;
  },
};
