/**
 * sample-items.js — 示範商品：第一次開啟時放進清單，讓沒有商品圖片的人也能馬上試用。
 */
import * as Engine from "./engine/index.js";
import { newId } from "./utils.js";

export async function makeSampleItems() {
  const a = async (k, o) => {
    const c = await Engine.SAMPLE_ART[k]();
    return {
      id: newId(),
      img: Engine.canvasToDataURL(c, true),
      rgb: Engine.mainColor(c),
      status: "want",
      styles: [],
      mat: "",
      dim: {},
      sample: true,
      saved: true,
      ...o,
    };
  };
  return [
    await a("beige", {
      cat: "top",
      name: "米色針織上衣",
      price: 899,
      styles: ["簡約", "休閒"],
      mat: "棉混紡",
    }),
    await a("stripe", {
      cat: "top",
      name: "藍白條紋上衣",
      price: 1090,
      styles: ["休閒"],
      mat: "棉",
      dim: {
        bust: 54,
        len: 62,
      },
    }),
    await a("gray", {
      cat: "top",
      name: "灰色針織上衣",
      price: 780,
      styles: ["簡約"],
      mat: "羊毛",
      status: "own",
    }),
    await a("jeans", {
      cat: "bottom",
      name: "深藍直筒褲",
      price: 1280,
      styles: ["簡約", "休閒"],
      mat: "丹寧",
      status: "own",
    }),
    await a("pearl", {
      cat: "ear",
      name: "珍珠耳環",
      price: 390,
      styles: ["正式", "簡約"],
    }),
    await a("band", {
      cat: "band",
      name: "緞面髮箍",
      price: 290,
      styles: ["甜美"],
    }),
    await a("glass", {
      cat: "glass",
      name: "玳瑁色眼鏡",
      price: 690,
      styles: ["復古"],
    }),
    await a("sofa", {
      cat: "furn",
      name: "奶茶色三人沙發",
      price: 13800,
      dim: {
        w: 190,
        d: 90,
        h: 82,
      },
    }),
    await a("fryer", {
      cat: "app",
      name: "氣炸鍋",
      price: 2490,
      dim: {
        w: 32,
        d: 38,
        h: 34,
      },
    }),
  ];
}
