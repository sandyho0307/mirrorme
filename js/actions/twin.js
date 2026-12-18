/**
 * twin.js — 數位分身的動作：儲存尺寸與偏好、確認學習紀錄、問分身。
 */
import { app } from "../state.js";
import { goBack, renderPage } from "../ui/router.js";
import { saveData } from "../storage.js";
import { $, toast, toggleInList } from "../utils.js";
import { applyRule } from "../learning.js";
import { askAdvisor } from "../advisor.js";

export const TWIN_ACTIONS = {
  // 選喜歡的版型
  ufit: (v) => {
    readBodyForm();
    app.data.user.fit = app.data.user.fit === v ? "" : v;
    renderPage(true);
  },
  // 儲存外觀資料
  usave: () => {
    readBodyForm();
    saveData();
    toast("已儲存");
    goBack();
  },
  // 刪除本人照片
  pdel: () => {
    app.photo = null;
    app.data.person = null;
    saveData();
    toast("照片已刪除");
    renderPage(true);
  },
  // 選風格
  pst: (v) => {
    readPrefsForm();
    toggleInList(app.data.prefs.styles, v);
    saveData();
    renderPage(true);
  },
  // 選色系
  pco: (v) => {
    readPrefsForm();
    toggleInList(app.data.prefs.colors, v);
    saveData();
    renderPage(true);
  },
  // 選不喜歡的材質
  pdi: (v) => {
    readPrefsForm();
    toggleInList(app.data.prefs.dis, v);
    saveData();
    renderPage(true);
  },
  // 儲存偏好
  psave: () => {
    readPrefsForm();
    saveData();
    toast("已儲存");
    goBack();
  },
  // 確認一筆學習紀錄
  lok: (v) => {
    const l = app.data.logs.find((x) => x.id === v);
    l.st = "ok";
    applyRule(l.rule, 1);
    saveData();
    toast("之後的建議會參考這項偏好");
    renderPage(true);
  },
  // 刪除或否認一筆學習紀錄
  ldel: (v) => {
    const l = app.data.logs.find((x) => x.id === v);
    if (l.st === "ok") applyRule(l.rule, 0);
    l.st = "off";
    saveData();
    renderPage(true);
  },
  // 開啟偏好學習
  lon: () => {
    app.data.consent.learn = true;
    saveData();
    renderPage(true);
  },
  // 選要問的商品
  aisel: (v) => {
    app.ui.ai = v;
    renderPage(true);
  },
  // 點選建議問題
  ask: askAdvisor,
};

// 讀取「外觀分身」的尺寸表單
export const readBodyForm = () => {
  for (const k of ["h", "bust", "waist", "hip"]) app.data.user[k] = $("#u_" + k).value;
};

// 讀取「偏好與預算」表單
export const readPrefsForm = () => {
  for (const k in app.data.prefs.budget) app.data.prefs.budget[k] = +$("#b_" + k).value || 0;
  app.data.prefs.remind = $("#prem").checked;
};
