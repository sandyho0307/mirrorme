/**
 * utils.js — 到處都會用到的小工具：找元素、跳脫 HTML、金額格式、提示訊息。
 */
// 用 CSS 選擇器找到畫面上的一個元素
export const $ = (s) => document.querySelector(s);

// 把文字裡的 < > & 等符號轉成安全格式，避免使用者輸入的內容破壞畫面
export const escapeHtml = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt() + ";");

// 數字轉成「NT$1,234」，沒填就顯示「未填價格」
export const money = (n) => (n ? "NT$" + Number(n).toLocaleString("en-US") : "未填價格");

export let toastTimer;

// 在畫面下方顯示一句提示，幾秒後自動消失
export const toast = (m) => {
  const t = $("#toast");
  t.textContent = m;
  t.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("on"), 2600);
};

// 產生一個不重複的 id
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

// 清單裡有就移除、沒有就加入（多選按鈕用）
export const toggleInList = (a, v) => {
  const i = a.indexOf(v);
  i < 0 ? a.push(v) : a.splice(i, 1);
};
