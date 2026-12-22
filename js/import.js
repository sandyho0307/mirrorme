/**
 * import.js — 【功能 02】匯入商品：處理商品圖片去背，讀取表單填寫的品名、價格、尺寸。
 */
import { app } from "./state.js";
import { WEAR_CATS } from "./config.js";
import * as Engine from "./engine/index.js";
import { $ } from "./utils.js";
import { renderPage } from "./ui/router.js";

// 依商品類型與去背方式，選擇要用的去背函式
async function cutImage(d) {
  if (d.type === "worn" && WEAR_CATS.includes(d.cat))
    return Engine.extractWornGarment(d.cv, d.cat);
  if (d.cutBy === "color") return Engine.removeBackground(d.cv, d.tol);
  // 同一張圖的 AI 結果不會變，記下來，切換模式或類別時不用重算
  if (d.ai?.src !== d.cv) d.ai = { src: d.cv, ...(await Engine.aiRemoveBackground(d.cv)) };
  return d.ai;
}

// 重新去背
export async function recutImport() {
  const d = app.ui.im;
  if (!d?.cv) return;
  // AI 去背要等一段時間，途中可能又換圖或換模式，所以只採用最後一次的結果
  const run = (d.run = (d.run || 0) + 1);
  d.busy = true;
  let r, err;
  try {
    r = await cutImage(d);
    if (d.cat === "ear") r = { ...r, cv: Engine.pickOneEarring(r.cv) };
  } catch (e) {
    err = e;
    r = { cv: d.cv, ok: false };
  }
  if (run !== d.run) return;
  d.busy = false;
  d.cut = r.cv;
  d.bad = !r.ok;
  if (err) throw err;
}

// 去背完成後更新匯入頁。先保留等待時填的內容；已經離開匯入頁就不用更新
export function renderImport(keep) {
  if (app.page !== "import") return;
  readImportForm();
  renderPage(keep);
}

// 把匯入表單上目前填的內容存進 app.ui.im
export const readImportForm = () => {
  const d = app.ui.im,
    g = (k) => $("#" + k)?.value;
  if (!d || !$("#iname")) return;
  d.name = g("iname");
  d.price = g("iprice");
  d.mat = g("imat");
  d.dim = {
    w: g("iw") ?? d.dim.w,
    d: g("id") ?? d.dim.d,
    bust: g("ib") ?? d.dim.bust,
    len: g("il") ?? d.dim.len,
  };
};
