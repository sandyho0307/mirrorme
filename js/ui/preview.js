/**
 * preview.js — 預覽繪圖：依照目前頁面，把人像、衣服、唇色、配件、家具畫到畫面上的 canvas。
 */
import { app, findItem } from "../state.js";
import * as Engine from "../engine/index.js";
import { currentLook, garmentOf, getPerson, itemCanvas, wornAccessories } from "../person.js";
import { ACC_CATS, HAIR_COLORS, LIP_COLORS, ROOM_CATS, WEAR_CATS } from "../config.js";
import { paintCanvas } from "./components.js";
import { $, toast } from "../utils.js";

// 造型與配件頁：把畫面裁到臉部附近
export const cropToFace = (a, c) => {
  if (app.ui.full || !a.fw) return c;
  const f = a.fw,
    w = Math.min(a.w, f * 3),
    h = Math.min(a.h, f * 3.1),
    x = Math.max(0, Math.min(a.w - w, (a.side[0].x + a.side[1].x) / 2 - w / 2)),
    y = Math.max(0, Math.min(a.h - h, a.top.y - f * 0.75));
  const o = Engine.makeCanvas(w, h);
  o.getContext("2d").drawImage(c, -x, -y);
  return o;
};

// 依目前頁面畫出預覽圖
export async function drawPreview() {
  const n = ++app.drawSeq; // 如果畫到一半又被觸發，舊的結果就不顯示
  // 首頁與歡迎頁：示範人像穿第一件上衣
  if (app.page === "home" || app.page === "consent") {
    const i = app.data.items.find((x) => x.cat === "top") || null,
      a = (app.demo ??= Engine.makeDemoPerson()),
      c = Engine.composeImage(a, {
        garment: i && (await garmentOf(i)),
        look: {
          lip: LIP_COLORS[2][1],
          hair: HAIR_COLORS[2][1],
          k: 0.8,
        },
      }),
      o = Engine.makeCanvas(400, 470);
    o.getContext("2d").drawImage(c, -120, -50);
    if (n === app.drawSeq) paintCanvas($("#hc"), o);
    return;
  }
  // 試穿、造型、配件：人像 + 衣服 + 唇色髮色 + 配件
  if (app.page === "tryon" || app.page === "style" || app.page === "acc") {
    const a = await getPerson(),
      i = findItem(app.ui.g),
      g = i && (app.page === "tryon" || app.ui.gon) ? await garmentOf(i) : null;
    let c = Engine.composeImage(a, {
      garment: g,
      adj: app.ui.ad,
      clip: app.ui.clip,
      colorOnly: !!app.ui.co,
      look: currentLook(),
      acc: await wornAccessories(),
    });
    if (n !== app.drawSeq) return;
    app.original = a.src;
    if (app.page !== "tryon") {
      c = cropToFace(a, c);
      app.original = cropToFace(a, a.src);
    }
    app.result = c;
    paintCanvas($("#cv"), app.showOriginal ? app.original : app.result);
  }
  // 居家擺放：房間照片 + 家具（大小依「商品寬度 ÷ 照片寬度」換算）
  if (
    app.page === "room" ||
    (app.page === "item" && ROOM_CATS.includes(findItem(app.pageArg)?.cat))
  ) {
    const i = findItem(app.page === "room" ? app.ui.f : app.pageArg),
      bg = app.data.room
        ? await Engine.imageToCanvas(app.data.room, 1000)
        : await (app.cache.room ??= Engine.SAMPLE_ART.room());
    app.original = bg;
    const c = Engine.makeCanvas(bg.width, bg.height),
      x = c.getContext("2d");
    x.drawImage(bg, 0, 0);
    if (i) {
      const g = await itemCanvas(i),
        ad = (app.ui.fa ??= {
          x: 0.5,
          y: 0.82,
          s: 1,
        }),
        pw = ((+i.dim.w || 120) / (+app.data.space.view || 360)) * c.width * ad.s,
        ph = (pw * g.height) / g.width,
        X = ad.x * c.width,
        Y = (i.cat === "app" && !app.ui.mv ? 0.72 : ad.y) * c.height;
      x.save();
      x.fillStyle = "rgba(50,32,18,.22)";
      x.beginPath();
      x.ellipse(X, Y - ph * 0.02, pw * 0.5, pw * 0.055, 0, 0, 7);
      x.fill();
      x.restore();
      x.imageSmoothingQuality = "high";
      x.drawImage(g, X - pw / 2, Y - ph, pw, ph);
    }
    if (n !== app.drawSeq) return;
    app.result = c;
    paintCanvas($("#cv"), app.showOriginal ? app.original : app.result);
    // 適配分析頁：這件商品的模擬圖
  } else if (app.page === "item") {
    const i = findItem(app.pageArg),
      a = await getPerson();
    if (!i) return;
    let c;
    if (WEAR_CATS.includes(i.cat))
      c = Engine.composeImage(a, {
        garment: await garmentOf(i),
        look: currentLook(),
        adj: app.ui.g === i.id ? app.ui.ad : null,
      });
    else
      c = cropToFace(
        a,
        Engine.composeImage(a, {
          acc: [
            {
              kind: i.cat,
              cv: await itemCanvas(i),
              adj: app.data.acc[i.cat]?.adj,
            },
          ],
          look: currentLook(),
        }),
      );
    if (n === app.drawSeq) paintCanvas($("#cv"), c);
  }
  // 比較頁：每件商品各畫一張
  if (app.page === "compare")
    for (const e of document.querySelectorAll("canvas[data-c]")) {
      const i = findItem(e.dataset.c);
      let c;
      if (WEAR_CATS.includes(i.cat)) {
        const a = await getPerson();
        c = Engine.composeImage(a, {
          garment: await garmentOf(i),
          look: currentLook(),
        });
      } else if (ACC_CATS.includes(i.cat)) {
        const a = await getPerson(),
          t = app.ui.full;
        app.ui.full = false;
        c = cropToFace(
          a,
          Engine.composeImage(a, {
            acc: [
              {
                kind: i.cat,
                cv: await itemCanvas(i),
              },
            ],
            look: currentLook(),
          }),
        );
        app.ui.full = t;
      } else c = await itemCanvas(i);
      paintCanvas(e, c);
    }
  // 分身首頁
  if (app.page === "twin") {
    const a = await getPerson(),
      i = findItem(app.ui.g);
    paintCanvas(
      $("#cv"),
      Engine.composeImage(a, {
        look: currentLook(),
        acc: await wornAccessories(),
        garment: i ? await garmentOf(i) : null,
        adj: app.ui.ad,
      }),
    );
  }
  // 匯入頁：去背結果，透明處畫灰白格子
  if (app.page === "import" && app.ui.im?.cut) {
    const g = app.ui.im.cut,
      c = Engine.makeCanvas(g.width, g.height),
      x = c.getContext("2d");
    for (let i = 0; i < c.width; i += 22)
      for (let j = 0; j < c.height; j += 22) {
        x.fillStyle = ((i + j) / 22) % 2 ? "#E4E6E1" : "#F7F8F5";
        x.fillRect(i, j, 22, 22);
      }
    x.drawImage(g, 0, 0);
    paintCanvas($("#cv"), c);
  }
}

export let frameId;

// 請瀏覽器在下一個畫格重畫（滑桿拖動時不會卡）
export const redraw = () => {
  cancelAnimationFrame(frameId);
  frameId = requestAnimationFrame(() =>
    drawPreview().catch((e) => {
      console.error(e);
      toast(e.message);
    }),
  );
};
