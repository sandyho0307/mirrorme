/**
 * account.js — 【功能 10、12】我的：資料與隱私、會員方案（示意）、說明頁。
 */
import { app } from "../state.js";
import { switchHtml } from "../ui/components.js";

export const ACCOUNT_VIEWS = {
  // 我的
  me: () =>
    `<h1>我的</h1><div class="col"><button class="btn s" data-go="privacy">資料與隱私</button><button class="btn s" data-go="plans">會員方案（示意）</button><button class="btn s" data-go="about">這個 demo 怎麼運作</button><button class="btn s" data-a="fill">填入示範分身資料</button><button class="btn s" data-a="clean">清除示範商品</button></div>`,
  // 資料與隱私（畫面 20）
  privacy: () => {
    const c = app.data.consent;
    return `<h1>資料與隱私</h1><p class="sub">照片都在你的手機或電腦上處理，不會上傳。下面決定要不要留在這個瀏覽器裡。</p>${switchHtml("c_photo", "記住我的照片", c.photo)}${switchHtml("c_space", "記住房間照片", c.space)}${switchHtml("c_learn", "學習我的偏好", c.learn)}<p class="note">關閉後，照片只在這次使用時存在，關掉頁面就消失。</p><div class="col"><button class="btn" data-a="view">查看已儲存的資料</button><button class="btn d" data-a="wipe">${app.ui.sure ? "再按一次，全部刪除" : "刪除全部資料"}</button></div><pre id="pv" class="note" style="white-space:pre-wrap;overflow-wrap:anywhere"></pre>`;
  },
  // 會員方案（畫面 24，示意）
  plans: () =>
    `<h1>會員方案</h1><p class="sub">示意畫面，不會收費。價格為企劃書的暫定值。</p><div class="say" style="margin:14px 0 0;border-radius:18px"><b>免費體驗　NT$0</b>\n基礎模擬、分身設定、有限生成額度</div><div class="say" style="margin:10px 0 0;border-radius:18px"><b>進階會員　NT$149／月</b>\n較高生成額度、進階比較、深入分析</div>`,
  // 說明頁
  about: () =>
    `<h1>這個 demo 怎麼運作</h1><p>人物、頭髮、嘴唇與衣服的辨識，使用 Google 開源的 MediaPipe 模型，直接在你的瀏覽器裡執行，不需要付費 API。</p><p>第一次使用自己的照片時要下載約 50 MB 的模型，建議先連 Wi-Fi 開一次。</p><p>商品去背使用開源的 U²-Net-p 模型，一樣在瀏覽器裡執行，第一次匯入商品圖片時要下載約 21 MB。</p><h2>做得到</h2><p>換唇色與髮色、把商品圖片貼到身上、試戴配件、依尺寸擺放家具、依規則分析適不適合。</p><h2>做不到</h2><p>模擬布料垂墜與轉身、從照片量出身形、自動讀取商品價格與尺寸表。</p><h2>拍照建議</h2><p>正面站直、雙手自然下垂、穿合身上衣、光線均勻。造型與配件用臉部清楚的正面照。</p>`,
};
