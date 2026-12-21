/**
 * account.js — 「我的」頁面的動作：填入示範資料、清除示範商品、查看與刪除全部資料。
 */
import { app, defaultData } from "../state.js";
import { cancelSave, dbRun, saveData } from "../storage.js";
import { $, toast } from "../utils.js";
import { goTo, renderPage } from "../ui/router.js";
import { makeSampleItems } from "../sample-items.js";

export const ACCOUNT_ACTIONS = {
  // 企業端儀表板：切換資料來源（all 示範＋真實回饋／mine 只看真實回饋）
  bsrc: (v) => {
    app.ui.bsrc = v;
    renderPage(true);
  },
  // 填入示範分身資料（報告示範用）
  fill: () => {
    app.data.user = {
      h: 165,
      bust: 84,
      waist: 68,
      hip: 92,
      fit: "偏寬鬆",
    };
    app.data.prefs.styles = ["簡約", "休閒"];
    app.data.prefs.colors = ["低飽和", "大地色"];
    app.data.prefs.dis = ["刺癢"];
    saveData();
    toast("已填入示範的尺寸與偏好");
    goTo("twin", null, 1);
  },
  // 清除示範商品
  clean: () => {
    app.data.items = app.data.items.filter((i) => !i.sample);
    app.data.acc = {};
    saveData();
    toast("示範商品已清除");
    goTo("home", null, 1);
  },
  // 查看已儲存的資料
  view: () => {
    $("#pv").textContent = JSON.stringify(
      {
        ...app.data,
        items: app.data.items.map((i) => ({
          ...i,
          img: "（圖片）",
        })),
        person: app.data.person ? "（照片）" : null,
        room: app.data.room ? "（照片）" : null,
      },
      null,
      1,
    );
  },
  // 刪除全部資料（要按兩次）
  wipe: () => {
    if (!app.ui.sure) {
      app.ui.sure = 1;
      return renderPage(true);
    }
    dbRun("readwrite", (s) => s.clear()).catch(() => {});
    cancelSave();
    app.data = defaultData();
    app.photo = null;
    app.ui = {};
    app.backStack = [];
    makeSampleItems().then((i) => {
      app.data.items = i;
      goTo("consent", null, 1);
      toast("全部資料已刪除");
    });
  },
};
