/**
 * person.js — 人像與商品圖片：取得目前要用的人（本人照片或示範人像），以及商品的圖片。
 */
import * as Engine from "./engine/index.js";
import { app, findItem } from "./state.js";
import { saveData } from "./storage.js";
import { toast } from "./utils.js";
import { ACC_CATS, HAIR_COLORS, LIP_COLORS } from "./config.js";

export const itemCanvasCache = {};

// 人物照的處理解析度（最長邊）。配件試戴會放大臉部，太小會糊
const PERSON_MAX = 1600;

// 取得商品圖片的畫布（第一次讀取後會快取）
export const itemCanvas = async (i) =>
  (itemCanvasCache[i.id] ??= await Engine.imageToCanvas(i.img, 900));

// 把商品整理成試穿引擎需要的格式：圖片、類別、主色
export const garmentOf = async (i) => ({
  cv: await itemCanvas(i),
  kind: i.cat,
  rgb: i.rgb,
});
// 取得目前要試穿的人：有上傳照片就分析照片，否則用示範人像
export async function getPerson() {
  if (app.photo) return app.photo;
  if (app.data.person) {
    app.photo = await Engine.analyzePerson(await Engine.imageToCanvas(app.data.person, PERSON_MAX));
    return app.photo;
  }
  return (app.demo ??= Engine.makeDemoPerson());
}

// 使用者上傳本人照片：縮小、分析，並記下來
export async function usePhoto(file) {
  const c = await Engine.imageToCanvas(file, PERSON_MAX);
  const a = await Engine.analyzePerson(c);
  app.photo = a;
  app.data.person = Engine.canvasToDataURL(c);
  saveData();
  if (a.warn.length) toast(a.warn[0]);
}

// 目前選的唇色、髮色與濃淡（轉成顏色數值）
export const currentLook = () => ({
  lip: LIP_COLORS[app.data.look.lip][1],
  hair: HAIR_COLORS[app.data.look.hair][1],
  k: app.data.look.k,
});

// 目前戴著的配件清單
export const wornAccessories = async () => {
  const o = [];
  for (const k of ACC_CATS) {
    const a = app.data.acc[k],
      i = a && findItem(a.id);
    if (i)
      o.push({
        kind: k,
        cv: await itemCanvas(i),
        adj: a.adj,
      });
  }
  return o;
};
