/**
 * items.js — 【功能 02、05、06】商品相關頁面：匯入、適配分析、編輯、多商品比較、收藏、購後回饋。
 */
import { app, findItem } from "../state.js";
import {
  checkRowsHtml,
  chipsHtml,
  fieldHtml,
  filePickerHtml,
  itemRowHtml,
  itemStripHtml,
  simulatePage,
  sliderHtml,
  stageHtml,
  switchHtml,
} from "../ui/components.js";
import { CATEGORY_NAMES, ROOM_CATS, STATUS_LABEL, STYLES, WEAR_CATS } from "../config.js";
import { analyzeFit, budgetKey, colorName } from "../fit-analysis.js";
import { escapeHtml, money } from "../utils.js";

export const ITEM_VIEWS = {
  // 匯入商品（畫面 04）
  import: () => {
    const d = (app.ui.im ??= {
      cat: "top",
      name: "",
      price: "",
      mat: "",
      styles: [],
      dim: {},
      tol: 26,
      type: "flat",
      cutBy: "ai", // 去背方式：ai = AI 自動、color = 依背景色
    });
    const flat = d.type === "flat" || !WEAR_CATS.includes(d.cat),
      ai = d.cutBy === "ai";
    return `<h1>匯入商品</h1><p class="sub">只需要一張圖片：商品照、網頁截圖或自己拍的都可以。</p><p class="note">建議先裁切到只剩商品。整頁截圖會自動找出商品照片，但不一定找得準。</p>
 ${d.cv ? stageHtml(false) : ""}${d.crop ? `<p class="note">${d.whole ? "目前用整張圖去背。" : "已自動裁出截圖裡的商品照片，價格、標題、按鈕不會被當成商品。"}</p><button class="btn" data-a="iwhole">${d.whole ? "只用商品照片" : "改用整張圖"}</button>` : ""}<div class="col">${filePickerHtml("fi", d.cv ? "換一張圖片" : "選擇或拍攝商品圖片", d.cv ? "" : "p")}</div>
 <h2>這是什麼商品</h2><div class="chips">${Object.entries(CATEGORY_NAMES)
   .map(
     ([k, v]) =>
       `<button class="chip" data-a="icat" data-v="${k}" aria-pressed="${d.cat === k}">${v}</button>`,
   )
   .join("")}</div>
 ${
   d.cv
     ? `${WEAR_CATS.includes(d.cat) ? `<div class="tabs"><button data-a="ity" data-v="flat" aria-pressed="${d.type === "flat"}">平拍商品圖</button><button data-a="ity" data-v="worn" aria-pressed="${d.type === "worn"}">有人穿著的圖</button></div>` : ""}
 ${flat ? `<div class="tabs" role="group" aria-label="去背方式"><button data-a="icut" data-v="ai" aria-pressed="${ai}">AI 自動</button><button data-a="icut" data-v="color" aria-pressed="${!ai}">依背景色</button></div>${ai ? "" : sliderHtml("tol", "去背", 8, 60, d.tol)}` : ""}<p class="note">${flat && ai ? (d.bad ? "AI 沒有抓到完整的商品。改用「依背景色」，或換一張商品更清楚的圖片。" : "灰底格子是會去掉的部分；AI 結果不理想時，改用「依背景色」。") : d.bad ? "背景較複雜，去背可能不完整。調整滑桿，或先裁成單純背景的圖片。" : "灰底格子是會去掉的部分；邊緣沒去乾淨時往右拉。"}</p>
 <h2>確認商品資料</h2><div class="col">${fieldHtml("iname", "品名", d.name, "text", "例如：米色針織上衣")}<div class="row">${fieldHtml("iprice", "價格（NT$）", d.price, "number")}${fieldHtml("imat", "材質（選填）", d.mat, "text", "例如：棉")}</div>
 ${ROOM_CATS.includes(d.cat) ? `<div class="row">${fieldHtml("iw", "寬（公分）", d.dim.w, "number")}${fieldHtml("id", "深（公分）", d.dim.d, "number")}</div>` : d.cat !== "ear" && WEAR_CATS.includes(d.cat) ? `<div class="row">${fieldHtml("ib", d.cat === "bottom" ? "腰寬（平量公分）" : "胸寬（平量公分）", d.dim.bust, "number")}${fieldHtml("il", "長度（公分）", d.dim.len, "number")}</div>` : ""}</div>
 ${ROOM_CATS.includes(d.cat) ? "" : `<h2>風格</h2>${chipsHtml(STYLES, (x) => d.styles.includes(x), "isty")}`}
 <div class="col"><button class="btn p" data-a="isave">下一步：開始模擬</button></div>`
     : ""
 }`;
  },
  // 適配分析（畫面 09）
  item: () => {
    const i = findItem(app.pageArg);
    if (!i) return "<h1>找不到商品</h1>";
    const j = analyzeFit(i),
      q = j.r.filter((x) => x.s === "q" && x.k !== "安全");
    return `<h1>適配分析</h1><p class="sub">${escapeHtml(i.name)}・${money(i.price)}${i.sample ? "・示範商品" : ""}</p><div class="stage"><canvas id="cv" aria-label="${escapeHtml(i.name)} 模擬圖"></canvas><div class="busy" id="busy" hidden><p></p><div class="bar"><i></i></div></div></div>
 <div class="vd"><b>${j.v}</b><p>${j.v === "資料不足" ? "補上幾項資料，建議才有依據。" : j.v === "適合你" ? "目前已知的條件都符合。" : j.v === "可以考慮" ? "有幾項需要你自己衡量。" : "有明顯不符合的地方。"}</p></div>${checkRowsHtml(j.r)}
 <p class="note">依你填的資料與商品資料逐項比對，沒有資料的項目不會猜測。</p>
 <div class="col">${q.length ? `<button class="btn s" data-go="${q.some((x) => /商品/.test(x.t)) ? "edit" : "appear"}" data-v="${i.id}">補充缺少的資料</button>` : ""}<button class="btn p" data-go="${simulatePage(i)}" data-v="${i.id}">開始模擬</button>
 <div class="row"><button class="btn" data-a="save" data-v="${i.id}">${i.status === "want" ? "已在待購" : i.status === "own" ? "已擁有" : "加入待購"}</button><button class="btn" data-a="cmp" data-v="${i.id}">加入比較</button><button class="btn" data-a="bought" data-v="${i.id}">我買了</button><button class="btn" data-go="ask" data-v="${i.id}">問我的分身</button><button class="btn" data-go="edit" data-v="${i.id}">編輯資料</button><button class="btn d" data-a="del" data-v="${i.id}">刪除商品</button></div></div>`;
  },
  // 編輯商品資料
  edit: () => {
    const i = findItem(app.pageArg);
    return `<h1>編輯商品</h1><div class="col">${fieldHtml("e_name", "品名", i.name)}<div class="row">${fieldHtml("e_price", "價格（NT$）", i.price, "number")}${fieldHtml("e_mat", "材質", i.mat)}${ROOM_CATS.includes(i.cat) ? fieldHtml("e_w", "寬（公分）", i.dim.w, "number") + fieldHtml("e_d", "深（公分）", i.dim.d, "number") : WEAR_CATS.includes(i.cat) ? fieldHtml("e_bust", i.cat === "bottom" ? "腰寬（平量公分）" : "胸寬（平量公分）", i.dim.bust, "number") + fieldHtml("e_len", "長度（公分）", i.dim.len, "number") : ""}</div></div>${ROOM_CATS.includes(i.cat) ? "" : `<h2>風格</h2>${chipsHtml(STYLES, (x) => i.styles.includes(x), "esty")}`}<p class="note">胸寬平量：把衣服攤平，量兩側腋下的距離。</p><div class="col"><button class="btn p" data-a="esave">儲存並重新分析</button></div>`;
  },
  // 多商品比較（畫面 10）
  compare: () => {
    const l = (app.ui.cmp || []).map(findItem).filter(Boolean),
      w = (app.ui.w ??= {
        p: 1,
        s: 1,
        c: 1,
      }),
      sc = (i) => {
        const r = analyzeFit(i).r,
          g = (k) =>
            ({
              ok: 1,
              mid: 0.5,
              no: 0,
              q: 0.4,
            })[r.find((x) => x.k === k)?.s] ?? 0.4;
        return g("預算") * w.p + g("風格") * w.s + g("色彩") * w.c + g("尺寸");
      };
    const b = l.length > 1 ? [...l].sort((x, y) => sc(y) - sc(x)) : [];
    const tie = b.length > 1 && Math.abs(sc(b[0]) - sc(b[1])) < 0.05;
    return `<h1>多商品比較</h1><p class="sub">同一個人、同一張照片，最多 3 件。</p>${
      l.length
        ? `<div class="cmp" style="grid-template-columns:repeat(${l.length},minmax(0,1fr));margin-top:12px">${l
            .map(
              (i) =>
                `<div class="${!tie && b[0] === i ? "best" : ""}"><canvas data-c="${i.id}"></canvas><b>${escapeHtml(i.name)}</b><br>${money(i.price)}${analyzeFit(
                  i,
                )
                  .r.filter((x) => /風格|預算|色彩|尺寸/.test(x.k))
                  .map((x) => `<em class="${x.s}">${x.k}：${STATUS_LABEL[x.s]}</em>`)
                  .join(
                    "",
                  )}<button class="btn" style="margin-top:8px;font-size:14px" data-a="crm" data-v="${i.id}">移除</button></div>`,
            )
            .join(
              "",
            )}</div><div class="busy" id="busy" hidden style="position:static"><p></p><div class="bar"><i></i></div></div>
 ${b.length > 1 ? `<div class="vd"><b>${tie ? "兩件差不多" : escapeHtml(b[0].name) + "比較適合"}</b><p>${tie ? "目前條件分不出高下，看你喜歡哪個。" : "依目前資料與下方的重視程度排序。"}</p></div>` : '<p class="note">再加一件就能比較。</p>'}<h2>你比較重視什麼</h2>${sliderHtml("wp", "價格", 0, 3, w.p)}${sliderHtml("ws", "風格", 0, 3, w.s)}${sliderHtml("wc", "色彩", 0, 3, w.c)}`
        : '<p style="margin-top:16px">還沒有要比較的商品。從下面選幾件同類型的。</p>'
    }
 <h2>加入商品</h2>${itemStripHtml(
   app.data.items.filter(
     (i) => !l.includes(i) && (!l[0] || budgetKey(i.cat) === budgetKey(l[0].cat)),
   ),
   "",
   "cadd",
 )}${l.length > 1 ? '<button class="btn p" data-a="csave">儲存比較清單</button>' : ""}`;
  },
  // 我的收藏（畫面 11）
  saved: () => {
    const t = (app.ui.st ??= "want"),
      q = (app.ui.q || "").trim(),
      l = app.data.items.filter(
        (i) =>
          i.status === t && (!q || (i.name + CATEGORY_NAMES[i.cat] + colorName(i.rgb)).includes(q)),
      );
    return `<h1>我的收藏</h1><div class="tabs">${[
      ["want", "待購"],
      ["own", "已擁有"],
      ["cmp", "比較紀錄"],
    ]
      .map(([k, n]) => `<button data-a="st" data-v="${k}" aria-pressed="${t === k}">${n}</button>`)
      .join(
        "",
      )}</div>${t === "cmp" ? `<div class="list">${app.data.compares.map((c) => `<button class="li" style="grid-template-columns:1fr auto" data-a="copen" data-v="${c.id}"><div>${escapeHtml(c.ids.map((x) => findItem(x)?.name || "已刪除").join("、"))}<span>${escapeHtml(c.at)}</span></div><span class="tag">${c.ids.length} 件</span></button>`).join("") || "<p>還沒有儲存比較。</p>"}</div><div class="col"><button class="btn" data-go="compare">開始新的比較</button></div>` : `<label class="f">搜尋品名、類別或顏色<input id="sq" value="${escapeHtml(app.ui.q)}"></label><div class="list" id="sl" style="margin-top:10px">${l.map((i) => itemRowHtml(i, t === "own" ? (i.fb ? "已回饋" : "填回饋") : analyzeFit(i).v)).join("") || "<p>沒有符合的商品。</p>"}</div><div class="col"><button class="btn" data-go="import">匯入商品圖片</button></div>`}`;
  },
  // 購買後回饋（畫面 12）
  fb: () => {
    const i = findItem(app.pageArg),
      f = (app.ui.fb ??= {});
    const g = (k, l) =>
      `<h2>${
        {
          fit: "合身程度",
          sat: "整體滿意度",
          use: "使用頻率",
          st: "商品狀態",
          why: "退貨原因",
        }[k]
      }</h2><div class="chips">${l.map((x) => `<button class="chip" data-a="fset" data-k="${k}" data-v="${x}" aria-pressed="${f[k] === x}">${x}</button>`).join("")}</div>`;
    return `<h1>購買後回饋</h1><p class="sub">${escapeHtml(i.name)}</p>${g("st", ["已收到", "未收到", "已退貨"])}${f.st === "已退貨" ? g("why", ["尺寸", "色差", "材質", "其他"]) : ""}${WEAR_CATS.includes(i.cat) ? g("fit", ["偏小", "剛好", "偏大"]) : ""}${g("sat", ["1", "2", "3", "4", "5"])}${g("use", ["偶爾", "常用"])}<h2>補充</h2><textarea id="fn" placeholder="例如：材質稍微刺癢">${escapeHtml(f.note)}</textarea>${switchHtml("flearn", "用這次回饋更新分身", app.data.consent.learn)}<div class="col"><button class="btn p" data-a="fsend">送出回饋</button><button class="btn" data-go="saved">稍後再填</button></div>`;
  },
};
