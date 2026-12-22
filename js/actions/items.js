/**
 * items.js — 商品相關動作：比較、收藏、刪除、匯入、編輯、購後回饋。
 */
import { app, findItem } from "../state.js";
import { budgetKey } from "../fit-analysis.js";
import { $, newId, toast, toggleInList } from "../utils.js";
import { goBack, goTo, renderPage } from "../ui/router.js";
import { saveData } from "../storage.js";
import { addLearning, learnFromLike } from "../learning.js";
import { readImportForm, recutImport, renderImport } from "../import.js";
import { runWithBusy, simulatePage } from "../ui/components.js";
import * as Engine from "../engine/index.js";

export const ITEM_ACTIONS = {
  // 加入比較（最多 3 件，類別要相同）
  cmp: (v) => {
    const l = (app.ui.cmp ??= []),
      i = findItem(v);
    if (l[0] && findItem(l[0]) && budgetKey(findItem(l[0]).cat) !== budgetKey(i.cat))
      app.ui.cmp = [];
    if (!app.ui.cmp.includes(v)) {
      if (app.ui.cmp.length > 2) return toast("最多比較 3 件");
      app.ui.cmp.push(v);
    }
    goTo("compare");
  },
  // 在比較頁加入商品
  cadd: (v) => ITEM_ACTIONS.cmp(v) ?? renderPage(true),
  // 從比較中移除
  crm: (v) => {
    app.ui.cmp = app.ui.cmp.filter((x) => x !== v);
    renderPage(true);
  },
  // 儲存比較清單
  csave: () => {
    app.data.compares.unshift({
      id: newId(),
      ids: [...app.ui.cmp],
      at: new Date().toLocaleString("zh-TW", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    });
    saveData();
    toast("已存到收藏的比較紀錄");
  },
  // 打開儲存的比較
  copen: (v) => {
    app.ui.cmp = app.data.compares.find((c) => c.id === v).ids.filter(findItem);
    goTo("compare");
  },
  // 加入待購
  save: (v) => {
    const i = findItem(v);
    if (i.status === "none") {
      i.status = "want";
      learnFromLike(i);
      saveData();
      toast("已加入待購");
      renderPage(true);
    }
  },
  // 我買了 → 進入購後回饋
  bought: (v) => {
    findItem(v).status = "own";
    saveData();
    goTo("fb", v);
  },
  // 刪除商品
  del: (v) => {
    app.data.items = app.data.items.filter((i) => i.id !== v);
    for (const k in app.data.acc) if (app.data.acc[k].id === v) delete app.data.acc[k];
    app.ui.cmp = app.ui.cmp?.filter((x) => x !== v);
    saveData();
    app.backStack = [];
    toast("已刪除");
    goTo("saved", null, 1);
  },
  // 切換收藏分頁
  st: (v) => {
    app.ui.st = v;
    renderPage();
  },
  // 匯入：選商品類別
  icat: (v) => {
    readImportForm();
    app.ui.im.cat = v;
    app.ui.im.cv ? runWithBusy(recutImport).then(() => renderImport(true)) : renderPage(true);
  },
  // 匯入：平拍圖／有人穿著的圖
  ity: (v) => {
    readImportForm();
    app.ui.im.type = v;
    runWithBusy(recutImport, "辨識衣服…").then(() => renderImport(true));
  },
  // 匯入：整頁截圖改用整張圖，或改回只用自動找到的商品照片
  iwhole: () => {
    readImportForm();
    const d = app.ui.im;
    d.whole = !d.whole;
    d.cv = d.whole ? d.full : d.crop;
    d.cut = d.cv;
    renderPage(true);
    runWithBusy(recutImport, "去背中…").then(() => renderImport(true));
  },
  // 匯入：去背方式（ai = AI 自動、color = 依背景色）
  icut: (v) => {
    readImportForm();
    app.ui.im.cutBy = v;
    renderPage(true);
    runWithBusy(recutImport, "去背中…").then(() => renderImport(true));
  },
  // 匯入：選風格
  isty: (v) => {
    readImportForm();
    toggleInList(app.ui.im.styles, v);
    renderPage(true);
  },
  // 匯入：儲存並開始模擬
  isave: () => {
    readImportForm();
    const d = app.ui.im;
    if (d.busy) return toast("還在去背，請稍等一下");
    if (!d.name.trim()) {
      toast("請填寫品名");
      return $("#iname").focus();
    }
    const c = Engine.shrinkCanvas(d.cut, 900),
      i = {
        id: newId(),
        cat: d.cat,
        name: d.name.trim(),
        price: +d.price || 0,
        mat: d.mat,
        dim: d.dim,
        styles: d.styles,
        rgb: Engine.mainColor(c),
        img: Engine.canvasToDataURL(c, true),
        status: "want",
      };
    app.data.items.unshift(i);
    app.ui.im = null;
    saveData();
    goTo(simulatePage(i), i.id);
  },
  // 編輯：選風格
  esty: (v) => {
    readEditForm();
    toggleInList(findItem(app.pageArg).styles, v);
    renderPage(true);
  },
  // 編輯：儲存
  esave: () => {
    readEditForm();
    saveData();
    goBack();
    toast("已更新");
  },
  // 回饋：選一個選項
  fset: (v, b) => {
    app.ui.fb.note = $("#fn").value;
    app.ui.fb[b.dataset.k] = v;
    renderPage(true);
  },
  // 回饋：送出（並從回饋中學習）
  fsend: () => {
    const f = app.ui.fb,
      i = findItem(app.pageArg);
    f.note = $("#fn").value;
    if (!f.st) return toast("請先選擇商品狀態");
    const o = app.data.consent.learn;
    app.data.consent.learn = $("#flearn").checked;
    i.fb = f;
    if (f.st === "已退貨") i.status = "none";
    let n = app.data.logs.length;
    for (const [w, r] of [
      ["刺", "刺癢"],
      ["癢", "刺癢"],
      ["悶", "悶熱"],
      ["薄", "太薄"],
      ["皺", "易皺"],
    ])
      if (f.note.includes(w)) {
        addLearning("d" + r, `不喜歡「${r}」的材質`, () => `來自「${i.name}」的購後回饋`, {
          t: "dis",
          v: r,
        });
        break;
      }
    if (f.fit === "偏小")
      addLearning("fw", "上衣想要寬鬆一點", () => `「${i.name}」穿起來偏小`, {
        t: "fit",
        v: "偏寬鬆",
      });
    if (+f.sat >= 4) learnFromLike(i);
    n = app.data.logs.length - n;
    app.data.consent.learn = o || $("#flearn").checked;
    app.data.fb++;
    saveData();
    toast(n ? `分身新增 ${n} 筆紀錄，等你確認` : "謝謝，回饋已儲存");
    goTo(n ? "log" : "saved");
  },
};

// 讀取「編輯商品」表單
export const readEditForm = () => {
  const i = findItem(app.pageArg),
    g = (k) => $("#e_" + k)?.value;
  i.name = g("name") || i.name;
  i.price = +g("price") || 0;
  i.mat = g("mat");
  for (const k of ["w", "d", "bust", "len"]) if (g(k) != null) i.dim[k] = g(k);
};
