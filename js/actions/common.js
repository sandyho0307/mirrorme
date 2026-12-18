/**
 * common.js — 共用動作：返回、開始使用、看原圖、放大縮小。
 */
import { goBack, goTo, renderPage } from "../ui/router.js";
import { app } from "../state.js";
import { saveData } from "../storage.js";
import { paintCanvas } from "../ui/components.js";
import { $ } from "../utils.js";

export const COMMON_ACTIONS = {
  // 返回上一頁
  back: () => goBack(),
  // 歡迎頁按「開始體驗」
  start: () => {
    app.data.on = true;
    saveData();
    goTo("home", null, 1);
  },
  // 切換「看原圖／看效果」
  tog: (v, b) => {
    app.showOriginal = !app.showOriginal;
    b.textContent = app.showOriginal ? "看效果" : "看原圖";
    paintCanvas($("#cv"), app.showOriginal ? app.original : app.result);
  },
  // 放大臉部／看整體搭配
  zoom: () => {
    app.ui.full = !app.ui.full;
    renderPage(true);
  },
};
