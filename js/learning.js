/**
 * learning.js — 【功能 09】分身學習紀錄：從「喜歡」與購後回饋推測偏好，使用者確認後才會套用。
 */
import { app } from "./state.js";
import { newId } from "./utils.js";
import { colorTags } from "./fit-analysis.js";

// 新增或累加一筆學習紀錄（要先開啟「學習我的偏好」）
export function addLearning(key, text, src, rule) {
  if (!app.data.consent.learn) return;
  const o = app.data.logs.find((l) => l.key === key);
  if (o) {
    if (o.st === "off") return;
    o.n++;
    o.src = src(o.n);
  } else
    app.data.logs.unshift({
      id: newId(),
      key,
      text,
      n: 1,
      src: src(1),
      rule,
      st: "new",
    });
}

// 按「喜歡」時，記下這件商品的色系
export const learnFromLike = (i) => {
  const t = colorTags(i.rgb)[0];
  if (t)
    addLearning("c" + t, `喜歡${t}`, (n) => `來自 ${n} 次喜歡或收藏`, {
      t: "colors",
      v: t,
    });
};

// 使用者確認（或刪除）一筆紀錄時，把它加進（或移出）偏好設定
export const applyRule = (r, on) => {
  if (!r) return;
  const a = r.t === "fit" ? null : app.data.prefs[r.t];
  if (!a) {
    app.data.user.fit = on ? r.v : "";
    return;
  }
  const k = a.indexOf(r.v);
  if (on && k < 0) a.push(r.v);
  if (!on && k >= 0) a.splice(k, 1);
};
