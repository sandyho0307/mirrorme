/**
 * simulate.js — 模擬頁面的動作：選衣服、換唇色髮色、戴配件、選家具。
 */
import { app, findItem } from "../state.js";
import { saveData } from "../storage.js";
import { renderPage } from "../ui/router.js";
import { learnFromLike } from "../learning.js";
import { toast } from "../utils.js";

export const SIMULATE_ACTIONS = {
  // 改回示範人像
  demo: () => {
    app.photo = null;
    app.data.person = null;
    app.ui.ad = null;
    saveData();
    renderPage(true);
  },
  // 改回示範客廳
  rdemo: () => {
    app.data.room = null;
    saveData();
    renderPage(true);
  },
  // 選一件衣服
  gsel: (v) => {
    app.ui.g = app.page === "style" && app.ui.g === v && app.ui.gon ? null : v;
    app.ui.gon = !!app.ui.g;
    app.ui.ad = null;
    if (app.page === "style" && app.ui.g) app.ui.full = true;
    renderPage(true);
  },
  // 切換「貼上圖案／只換顏色」
  gm: (v) => {
    app.ui.co = v;
    renderPage(true);
  },
  // 按喜歡（加入待購並學習）
  like: () => {
    const i = findItem(app.ui.g);
    learnFromLike(i);
    if (i.status !== "own") i.status = "want";
    saveData();
    toast("已記下喜歡，並加入待購");
  },
  // 按不喜歡
  dis: () => {
    toast("已記下。可以換一件試試");
  },
  // 選唇色
  lip: (v) => {
    app.data.look.lip = +v;
    saveData();
    renderPage(true);
  },
  // 選髮色
  hair: (v) => {
    app.data.look.hair = +v;
    saveData();
    renderPage(true);
  },
  // 恢復原本的唇色髮色
  lreset: () => {
    app.data.look = {
      lip: 0,
      hair: 0,
      k: 0.8,
    };
    saveData();
    renderPage(true);
  },
  // 切換配件類別
  ak: (v) => {
    app.ui.ak = v;
    renderPage(true);
  },
  // 戴上一個配件
  asel: (v) => {
    app.data.acc[app.ui.ak] = {
      id: v,
      adj: {},
    };
    saveData();
    renderPage(true);
  },
  // 拿掉配件
  aoff: () => {
    delete app.data.acc[app.ui.ak];
    saveData();
    renderPage(true);
  },
  // 選一件家具或家電
  fsel: (v) => {
    app.ui.f = v;
    app.ui.fa = null;
    app.ui.mv = false;
    renderPage(true);
  },
};
