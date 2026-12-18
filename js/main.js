/**
 * main.js — 主程式入口：讀取上次的資料，沒有就放入示範商品，然後顯示第一個畫面。
 */
import "./events.js";
import * as Engine from "./engine/index.js";
import { showBusy } from "./ui/components.js";
import { dbRun } from "./storage.js";
import { app, defaultData } from "./state.js";
import { makeSampleItems } from "./sample-items.js";
import { renderPage } from "./ui/router.js";

Engine.setProgress((m, p) => showBusy(m + (p == null ? "…" : ` ${Math.round(p * 100)}%`), p));

(async () => {
  let s;
  try {
    s = await dbRun("readonly", (o) => o.get("state"));
  } catch {}
  if (s?.v === 1)
    app.data = {
      ...defaultData(),
      ...s,
    };
  else app.data.items = await makeSampleItems();
  app.ui.g = app.data.items.find((i) => i.cat === "top")?.id;
  app.page = app.data.on ? "home" : "consent";
  renderPage();
  window.__ready = 1;
})();
