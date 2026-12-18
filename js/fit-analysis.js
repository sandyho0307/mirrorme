/**
 * fit-analysis.js — 【功能 05】AI 適配分析：把商品和使用者資料逐項比對（風格、預算、色彩、尺寸、材質、衣櫃）。
 * 全部是固定規則，沒有資料的項目標成「待確認」，不會亂猜。
 */
import { app } from "./state.js";
import { ACC_CATS, ROOM_CATS, WEAR_CATS } from "./config.js";
import { money } from "./utils.js";

// RGB 顏色轉成 色相 / 飽和度 / 亮度，用來判斷色系
export const rgbToHsl = ([r, g, b]) => {
  r /= 255;
  g /= 255;
  b /= 255;
  const M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    l = (M + m) / 2,
    d = M - m;
  let h = 0;
  if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l, d];
};

// 依色相與亮度取一個中文顏色名稱，例如「米色」「深藍色」
export const colorName = (c) => {
  const [h, , l, d] = rgbToHsl(c);
  if (d < 0.075) return l > 0.86 ? "白色" : l < 0.2 ? "黑色" : "灰色";
  if (h < 48 && h >= 14) return l > 0.8 ? "米白色" : l > 0.58 ? "米色" : l > 0.42 ? "駝色" : "棕色";
  if (h < 14 || h >= 345) return l > 0.72 ? "粉色" : "紅色";
  if (h < 70) return "黃色";
  if (h < 165) return "綠色";
  if (h < 200) return "藍綠色";
  if (h < 255) return l < 0.4 ? "深藍色" : "藍色";
  if (h < 300) return "紫色";
  return "粉紫色";
};

// 判斷顏色屬於哪些色系標籤（低飽和、大地色…）
export const colorTags = (c) => {
  const [h, , l, d] = rgbToHsl(c),
    t = [];
  if (d < 0.3) t.push("低飽和");
  if (d >= 0.075 && h >= 14 && h < 55) t.push("大地色");
  if (d < 0.075) t.push("黑白灰");
  if (d > 0.5 && l > 0.4) t.push("明亮色");
  if (l > 0.7 && d > 0.08 && d < 0.4) t.push("粉嫩色");
  return t;
};

// 找出衣櫃裡同類別、顏色相近的已擁有商品
export const similarOwned = (i) =>
  app.data.items.filter(
    (o) =>
      o.id !== i.id &&
      o.status === "own" &&
      o.cat === i.cat &&
      Math.hypot(...o.rgb.map((v, k) => v - i.rgb[k])) < 50,
  );

// 商品類別對應到哪一個預算（服飾、配件、家具、家電）
export const budgetKey = (c) => (WEAR_CATS.includes(c) ? "wear" : ACC_CATS.includes(c) ? "acc" : c);

// 適配分析主程式。
// 回傳 { r: 每一項的結果, v: 整體建議 }
// 每一項 = { k: 項目名稱, s: 狀態, t: 說明 }，狀態 ok 符合 / mid 留意 / no 不符 / q 待確認
export function analyzeFit(i) {
  const r = [],
    p = app.data.prefs,
    bg = +p.budget[budgetKey(i.cat)] || 0,
    add = (k, s, t) =>
      r.push({
        k,
        s,
        t,
      });
  // 1. 風格（家具家電不比）
  if (!ROOM_CATS.includes(i.cat)) {
    if (!p.styles.length || !i.styles.length)
      add("風格", "q", !p.styles.length ? "還沒設定你喜歡的風格。" : "這件商品還沒選風格。");
    else {
      const m = i.styles.filter((s) => p.styles.includes(s));
      add(
        "風格",
        m.length ? "ok" : "mid",
        m.length
          ? `符合你喜歡的「${m.join("、")}」。`
          : `商品偏「${i.styles.join("、")}」，和你選的風格不同。`,
      );
    }
  }
  // 2. 預算：超出 15% 以內算「留意」，更多算「不符」
  if (!i.price || !bg) add("預算", "q", "需要商品價格與你的預算。");
  else {
    const d = i.price - bg;
    add(
      "預算",
      d <= 0 ? "ok" : d <= bg * 0.15 ? "mid" : "no",
      d <= 0
        ? `${money(i.price)}，在 ${money(bg)} 的預算內。`
        : `${money(i.price)}，比預算多 ${money(d)}。`,
    );
  }
  const ct = colorTags(i.rgb);
  // 3. 色彩
  if (!p.colors.length) add("色彩", "q", `商品是${colorName(i.rgb)}；還沒設定你喜歡的色系。`);
  else {
    const m = ct.filter((c) => p.colors.includes(c));
    add(
      "色彩",
      m.length ? "ok" : "mid",
      `${colorName(i.rgb)}${m.length ? `屬於你喜歡的「${m.join("、")}」。` : "不在你常選的色系裡。"}`,
    );
  }
  // 4. 尺寸。上衣：胸寬 × 2 − 胸圍 = 鬆份，依鬆份和喜歡的版型判斷
  if (i.cat === "top" || i.cat === "dress") {
    const b = +app.data.user.bust,
      f = +i.dim.bust;
    if (!b || !f)
      add(
        "尺寸",
        "q",
        `缺少${[!b && "你的胸圍", !f && "商品胸寬（平量）"].filter(Boolean).join("與")}，無法判斷合不合身。`,
      );
    else {
      const e = f * 2 - b,
        w = app.data.user.fit,
        n =
          e < 0
            ? ["no", "偏小，可能穿不下"]
            : e < 5
              ? [w === "修身" ? "ok" : "mid", "貼身"]
              : e <= 14
                ? [w === "修身" ? "mid" : "ok", "合身"]
                : [w === "偏寬鬆" ? "ok" : "mid", "寬鬆"];
      add(
        "尺寸",
        n[0],
        `衣服一圈約 ${f * 2} 公分，比你的胸圍${e < 0 ? "小" : "多"} ${Math.abs(Math.round(e))} 公分：${n[1]}。`,
      );
    }
    // 褲裙：腰寬 × 2 和腰圍比較
  } else if (i.cat === "bottom") {
    const b = +app.data.user.waist,
      f = +i.dim.bust;
    if (!b || !f)
      add(
        "尺寸",
        "q",
        `缺少${[!b && "你的腰圍", !f && "商品腰寬（平量）"].filter(Boolean).join("與")}，無法判斷。`,
      );
    else {
      const e = f * 2 - b;
      add(
        "尺寸",
        e < -1 ? "no" : e <= 6 ? "ok" : "mid",
        `腰圍一圈約 ${f * 2} 公分，比你${e < 0 ? "小" : "多"} ${Math.abs(Math.round(e))} 公分。`,
      );
    }
    // 家具家電：和可用空間比較，也試試轉 90 度
  } else if (ROOM_CATS.includes(i.cat)) {
    const { w, d } = app.data.space,
      a = +i.dim.w,
      b = +i.dim.d;
    if (!a || !b || !+w || !+d) add("尺寸", "q", "需要商品寬深與可用空間寬深。");
    else {
      const fit = a <= w && b <= d,
        rot = b <= w && a <= d;
      add(
        "尺寸",
        fit ? "ok" : rot ? "mid" : "no",
        fit
          ? `寬剩 ${w - a} 公分、深剩 ${d - b} 公分。${i.cat === "furn" ? "仍要確認門寬與搬運路徑。" : ""}`
          : rot
            ? "要轉向 90 度才放得下。"
            : "超出可用空間。",
      );
    }
    if (i.cat === "app") add("安全", "q", "散熱間距、電源與使用方式請依原廠說明確認。");
  }
  // 5. 材質：有不喜歡的材質感受就「不符」
  if (i.mat || p.dis.length) {
    const b = p.dis.filter(
      (d) => i.mat && (i.mat.includes(d) || (d === "刺癢" && /羊毛|馬海|粗針/.test(i.mat))),
    );
    if (b.length) add("材質", "no", `材質「${i.mat}」可能有你不喜歡的「${b.join("、")}」。`);
  }
  const n = similarOwned(i);
  // 6. 衣櫃：已經有相似的商品
  if (p.remind && i.status !== "own" && n.length)
    add("衣櫃", "mid", `你已經有相近的「${n.map((x) => x.name).join("」「")}」。`);
  // 整體建議：有「不符」→ 先不要急著買；已知項目太少 → 資料不足；有「留意」→ 可以考慮；都符合 → 適合你
  const c = r.filter((x) => x.k !== "衣櫃" && x.k !== "安全"),
    kn = c.filter((x) => x.s !== "q").length,
    no = r.some((x) => x.s === "no"),
    mid = r.some((x) => x.s === "mid");
  return {
    r,
    v: no
      ? "先不要急著買"
      : kn < 2
        ? "資料不足"
        : mid ||
            kn < c.length - 1 ||
            (WEAR_CATS.includes(i.cat) && c.some((x) => x.k === "尺寸" && x.s === "q"))
          ? "可以考慮"
          : "適合你",
  };
}
