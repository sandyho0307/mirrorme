/**
 * advisor.js — 【功能 09】問我的分身（AI 購物顧問）：依關鍵字判斷問題類型，用適配分析的結果回答。
 * 不會呼叫外部 AI，所有回答都來自使用者自己的資料。
 */
import { analyzeFit, colorName, rgbToHsl, similarOwned } from "./fit-analysis.js";
import { app, findItem } from "./state.js";
import { WEAR_CATS } from "./config.js";
import { $, toast } from "./utils.js";
import { renderPage } from "./ui/router.js";

// 依問題裡的關鍵字決定怎麼回答
export function advisorAnswer(q, i) {
  const j = analyzeFit(i),
    g = (k) => j.r.find((x) => x.k === k);
  if (/類似|相似|已經有|重複/.test(q)) {
    const n = similarOwned(i);
    return n.length
      ? `你已經有 ${n.length} 件相近的：${n.map((x) => x.name).join("、")}。如果用途相同，可以先不買。`
      : `衣櫃裡沒有和「${i.name}」顏色、類別相近的商品。`;
  }
  if (/尺寸|合身|大小|尺碼/.test(q))
    return g("尺寸")?.t || "配件沒有合身問題，請看商品標示的尺寸。";
  if (/搭|配/.test(q)) {
    const o = app.data.items.filter(
      (x) => x.id !== i.id && WEAR_CATS.includes(x.cat) && x.cat !== i.cat && x.status === "own",
    );
    if (!WEAR_CATS.includes(i.cat) || !o.length)
      return "先在收藏裡加入已擁有的衣服，我才能用你的衣櫃來搭。";
    const s = o
      .map((x) => {
        const a = rgbToHsl(i.rgb),
          b = rgbToHsl(x.rgb);
        return [x, Math.abs(a[2] - b[2]) + (Math.min(a[3], b[3]) < 0.15 ? 0.4 : 0)];
      })
      .sort((a, b) => b[1] - a[1])[0][0];
    return `可以搭你已經有的「${s.name}」：${colorName(i.rgb)}配${colorName(s.rgb)}，深淺有對比。`;
  }
  if (/預算|貴|價/.test(q)) return g("預算").t;
  if (/顏色|色/.test(q)) return g("色彩").t;
  const b = j.r.filter((x) => x.s === "no" || x.s === "mid"),
    o = j.r.filter((x) => x.s === "ok"),
    u = j.r.filter((x) => x.s === "q");
  return `${j.v}。${o.length ? `\n符合：${o.map((x) => x.k).join("、")}` : ""}${b.length ? `\n要留意：${b.map((x) => x.t).join("")}` : ""}${u.length ? `\n還不確定：${u.map((x) => x.k).join("、")}` : ""}`;
}

// 送出問題：把問與答加進對話，並捲到最下面
export const askAdvisor = (q) => {
  const i = findItem(app.ui.ai);
  if (!i) return toast("先選一件商品");
  (app.ui.chat ??= []).push(
    {
      me: 1,
      t: `${q}（${i.name}）`,
    },
    {
      t: advisorAnswer(q, i),
    },
  );
  renderPage(true);
  $("#mn").scrollTop = $("#chat").offsetTop + $("#chat").offsetHeight - 260;
};
