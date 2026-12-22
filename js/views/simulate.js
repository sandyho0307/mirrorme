/**
 * simulate.js — 【功能 03、04、11】模擬頁面：服飾試穿、造型參考（唇色髮色）、配件試戴、居家擺放。
 */
import { app, findItem } from "../state.js";
import {
  ACC_CATS,
  CATEGORY_NAMES,
  HAIR_COLORS,
  LIP_COLORS,
  ROOM_CATS,
  WEAR_CATS,
} from "../config.js";
import {
  checkRowsHtml,
  fieldHtml,
  filePickerHtml,
  itemStripHtml,
  sliderHtml,
  stageHtml,
  switchHtml,
} from "../ui/components.js";
import { analyzeFit } from "../fit-analysis.js";

export const SIMULATE_VIEWS = {
  // 服飾試穿（畫面 05、06）
  tryon: () => {
    const l = app.data.items.filter((i) => WEAR_CATS.includes(i.cat)),
      i = findItem(app.ui.g) || l[0];
    app.ui.g = i?.id;
    return `<h1>服飾試穿</h1>${stageHtml(true, true)}<p class="note">${app.photo || app.data.person ? "AI 視覺模擬，不保證合身。" : "目前是示範人像。上傳自己的正面站姿照，效果最準。"}</p>
 <div class="row">${filePickerHtml("fp", "上傳我的照片")}<button class="btn" data-a="demo">用示範人像</button></div>
 ${itemStripHtml(l, app.ui.g, "gsel")}${
   i
     ? `<div class="tabs"><button data-a="gm" data-v="" aria-pressed="${!app.ui.co}">貼上圖案</button><button data-a="gm" data-v="1" aria-pressed="${!!app.ui.co}">只換顏色</button></div>
 <details id="adj" ${app.ui.adj ? "open" : ""}><summary class="btn s">微調位置（也可以直接拖曳圖片）</summary>${sliderHtml("as", "大小", 0.6, 1.6, app.ui.ad?.s ?? 1)}${sliderHtml("al", "長度", 0.6, 1.6, app.ui.ad?.len ?? 1)}${sliderHtml("ar", "角度", -0.35, 0.35, app.ui.ad?.r ?? 0)}${i.cat === "bottom" ? "" : switchHtml("ac", "貼合身形", app.ui.clip !== false)}</details>
 <div class="row" style="margin-top:10px"><button class="btn" data-a="like">喜歡</button><button class="btn" data-a="dis">不喜歡</button></div>
 <div class="col"><button class="btn p" data-go="item" data-v="${i.id}">查看適配分析</button><div class="row"><button class="btn" data-go="style">加上唇色髮色</button><button class="btn" data-a="cmp" data-v="${i.id}">加入比較</button></div></div>`
     : ""
 }`;
  },
  // 造型參考：唇色、髮色（畫面 21A）
  style:
    () => `<h1>造型參考</h1><p class="sub">搭配衣服時參考用，不對應實際美妝商品。</p><div class="tabs"><button aria-pressed="true">造型參考</button><button data-go="acc" aria-pressed="false">配件試戴</button></div>${stageHtml()}
 <div class="row" style="margin-top:10px">${filePickerHtml("fp", "上傳正面照")}<button class="btn" data-a="zoom">${app.ui.full ? "放大臉部" : "看整體搭配"}</button></div>
 ${[
   ["唇色", LIP_COLORS, "lip"],
   ["髮色", HAIR_COLORS, "hair"],
 ]
   .map(
     ([t, l, k]) =>
       `<div class="sw"><b>${t}</b>${l.map(([n, c], j) => `<button data-a="${k}" data-v="${j}" aria-pressed="${app.data.look[k] === j}"><i style="background:${c ? `rgb(${c})` : "linear-gradient(135deg,#fff 45%,#8d9994 46%,#8d9994 54%,#fff 55%)"}"></i>${n}</button>`).join("")}</div>`,
   )
   .join("")}
 ${sliderHtml("lk", "濃淡", 0.2, 1, app.data.look.k)}<h2>搭配服飾</h2>${itemStripHtml(
   app.data.items.filter((i) => WEAR_CATS.includes(i.cat)),
   app.ui.g,
   "gsel",
 )}
 <div class="col"><button class="btn p" data-go="tryon">套用到試穿結果</button><button class="btn" data-a="lreset">恢復原色</button></div>`,
  // 配件試戴（畫面 21B）
  acc: () => {
    const k = (app.ui.ak ??= "ear"),
      l = app.data.items.filter((i) => i.cat === k),
      c = app.data.acc[k];
    return `<h1>配件試戴</h1><p class="sub">可以匯入自己想買的配件圖片。</p><div class="tabs"><button data-go="style" aria-pressed="false">造型參考</button><button aria-pressed="true">配件試戴</button></div>${stageHtml(true, true)}
 <div class="row" style="margin-top:10px">${filePickerHtml("fp", "上傳正面照")}<button class="btn" data-a="zoom">${app.ui.full ? "放大臉部" : "看整體搭配"}</button></div>
 <div class="chips" style="margin-top:10px">${ACC_CATS.map((x) => `<button class="chip" data-a="ak" data-v="${x}" aria-pressed="${x === k}">${CATEGORY_NAMES[x]}</button>`).join("")}</div>${itemStripHtml(l, c?.id, "asel")}
 ${
   c
     ? `${sliderHtml("cs", "大小", 0.4, 2.2, c.adj.s ?? 1)}${k !== "ear" ? sliderHtml("cr", "角度", -0.5, 0.5, c.adj.r ?? 0) : ""}<p class="note">拖曳圖片可以移動位置。大小為視覺模擬，請以商品標示尺寸為準。</p>
 <div class="col"><button class="btn p" data-go="item" data-v="${c.id}">查看適配分析</button><div class="row"><button class="btn" data-a="aoff">拿掉這個配件</button><button class="btn" data-a="cmp" data-v="${c.id}">加入比較</button></div></div>`
     : '<p class="note">點選一個配件就會戴上，不同類別可以同時戴。</p>'
 }`;
  },
  // 居家擺放（畫面 07、08、22）
  room: () => {
    const l = app.data.items.filter((i) => ROOM_CATS.includes(i.cat)),
      i = findItem(app.ui.f) || l[0];
    app.ui.f = i?.id;
    const s = app.data.space;
    return `<h1>居家擺放</h1>${stageHtml(true, true)}<p class="note">${app.data.room ? "" : "目前是示範客廳。"}拖曳商品移動位置；大小依你填的尺寸換算，靠近鏡頭時會有誤差。</p>
 <div class="row">${filePickerHtml("fr", "上傳房間照片")}${app.data.room ? '<button class="btn" data-a="rdemo">用示範客廳</button>' : `<button class="btn" data-go="import">匯入商品</button>`}</div>${itemStripHtml(l, app.ui.f, "fsel")}
 ${sliderHtml("fs", "大小", 0.5, 1.8, app.ui.fa?.s ?? 1)}<h2>空間尺寸（公分）</h2><div class="row">${fieldHtml("sv", "照片左右約多寬", s.view, "number")}${fieldHtml("sn", "空間名稱", s.name)}${fieldHtml("sw", "可用寬度", s.w, "number")}${fieldHtml("sd", "可用深度", s.d, "number")}</div>
 ${i ? `<div id="rj">${checkRowsHtml(analyzeFit(i).r.filter((x) => /尺寸|安全/.test(x.k)))}</div><div class="col"><button class="btn p" data-go="item" data-v="${i.id}">查看適配分析</button><button class="btn" data-a="cmp" data-v="${i.id}">加入比較</button></div>` : ""}`;
  },
};
