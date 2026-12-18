/**
 * import.js — 【功能 02】匯入商品：處理商品圖片去背，讀取表單填寫的品名、價格、尺寸。
 */
import { app } from "./state.js";
import { WEAR_CATS } from "./config.js";
import * as Engine from "./engine/index.js";
import { $ } from "./utils.js";

// 依商品類型重新去背
export async function recutImport() {
  const d = app.ui.im;
  if (!d?.cv) return;
  if (d.type === "worn" && WEAR_CATS.includes(d.cat)) {
    const r = await Engine.extractWornGarment(d.cv, d.cat);
    d.cut = r.cv;
    d.bad = !r.ok;
  } else {
    const r = Engine.removeBackground(d.cv, d.tol);
    d.cut = r.cv;
    d.bad = !r.ok;
  }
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
