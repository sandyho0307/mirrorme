/**
 * home.js — 【功能 01、02】首次體驗與首頁。
 */
import { app } from "../state.js";
import { itemRowHtml, switchHtml } from "../ui/components.js";
import { analyzeFit } from "../fit-analysis.js";

export const HOME_VIEWS = {
  // 首頁（畫面 03）
  home: () => `<h1>今天想搭什麼？</h1><p class="sub">上傳商品圖片，先看看適不適合你。</p>
 <button class="hero" data-go="tryon"><div><b>把衣服穿到自己身上</b><p class="note">用你的照片試穿</p></div><canvas id="hc"></canvas></button>
 <button class="btn p" data-go="import" style="margin-top:12px">匯入商品圖片</button>
 <div class="four"><button data-go="tryon">服飾試穿<span>上衣、褲裙、洋裝</span></button><button data-go="style">造型參考<span>唇色與髮色</span></button><button data-go="acc">配件試戴<span>耳環、髮箍、眼鏡</span></button><button data-go="room">居家擺放<span>家具與家電</span></button></div>
 <h2>最近的商品</h2><div class="list">${app.data.items
   .slice(0, 3)
   .map((i) => itemRowHtml(i, analyzeFit(i).v))
   .join("")}</div>
 ${app.data.items.some((i) => i.sample) ? '<p class="note">列表含示範商品，可在「我的」清除。</p>' : ""}`,
  // 首次歡迎與資料授權（畫面 01、02）
  consent: () =>
    `<h1>歡迎使用 MirrorMe</h1><p class="sub">先看見，再選擇。</p><div class="hero" style="cursor:default"><div><b>把網購變成你的試衣間</b></div><canvas id="hc"></canvas></div><h2>要記住哪些資料？</h2>${switchHtml("c_photo", "記住我的照片", app.data.consent.photo)}${switchHtml("c_space", "記住房間照片", app.data.consent.space)}${switchHtml("c_learn", "學習我的偏好", app.data.consent.learn)}<p class="note">全部關閉也能使用。照片只在這台裝置上處理，不會上傳。</p><div class="col"><button class="btn p" data-a="start">開始體驗</button></div>`,
};
