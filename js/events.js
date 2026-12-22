/**
 * events.js — 事件處理：所有按鈕點擊、輸入框、上傳檔案、拖曳都在這裡分派。
 *
 * 按鈕用兩種屬性：
 *   data-go="頁面名稱"  → 換頁（見 ui/router.js 的 goTo）
 *   data-a="動作名稱"   → 執行 actions/ 裡同名的函式，data-v 是參數
 */
import { app, findItem } from "./state.js";
import { readImportForm, recutImport, renderImport } from "./import.js";
import { goTo, renderPage } from "./ui/router.js";
import { ACTIONS } from "./actions/index.js";
import { $, toast } from "./utils.js";
import { askAdvisor } from "./advisor.js";
import * as Engine from "./engine/index.js";
import { checkRowsHtml, runWithBusy } from "./ui/components.js";
import { usePhoto } from "./person.js";
import { saveData } from "./storage.js";
import { redraw } from "./ui/preview.js";
import { analyzeFit } from "./fit-analysis.js";
import { roiHtml } from "./views/biz.js";

// 點擊：data-go 換頁，data-a 執行動作
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-a],[data-go]");
  if (!b || b.disabled) return;
  if (b.dataset.go) {
    if (app.page === "import") readImportForm();
    return goTo(b.dataset.go, b.dataset.v, b.dataset.tab);
  }
  ACTIONS[b.dataset.a]?.(b.dataset.v, b);
});

// 問我的分身：送出自己輸入的問題
document.addEventListener("submit", (e) => {
  e.preventDefault();
  const q = $("#aq")?.value.trim();
  if (q) askAdvisor(q);
});

// 上傳檔案、開關、放開滑桿
document.addEventListener("change", (e) => {
  const t = e.target,
    f = t.files?.[0];
  // 匯入商品：選了商品圖片 → 讀圖 → 整頁截圖就先找出商品照片 → 自動去背
  if (t.id === "fi" && f) {
    readImportForm();
    const d = app.ui.im;
    d.name ||= "";
    (async () => {
      try {
        // 先用高解析度找商品照片，裁好再縮小，商品才不會只剩一小塊
        const big = await Engine.imageToCanvas(f, 2400),
          r = Engine.findProductRegion(big);
        d.full = Engine.shrinkCanvas(big, 800);
        d.crop = r && Engine.shrinkCanvas(Engine.cropRegion(big, r), 800);
        d.whole = !r;
        d.cv = d.crop || d.full;
        d.cut = d.cv;
      } catch (x) {
        return toast(x.message);
      }
      renderPage(true);
      await runWithBusy(recutImport, "去背中…");
      renderImport();
    })();
  }
  // 上傳本人照片 → 跑辨識模型
  if (t.id === "fp" && f)
    runWithBusy(() => usePhoto(f), "分析照片…").then(() => {
      app.ui.ad = null;
      renderPage(true);
    });
  // 上傳房間照片
  if (t.id === "fr" && f)
    Engine.imageToCanvas(f, 1000)
      .then((c) => {
        app.data.room = Engine.canvasToDataURL(c);
        saveData();
        renderPage(true);
      })
      .catch((x) => toast(x.message));
  // 資料授權開關（c_photo、c_space、c_learn）
  if (/^c_/.test(t.id)) {
    app.data.consent[t.id.slice(2)] = t.checked;
    saveData();
  }
  // 試穿：「貼合身形」開關
  if (t.id === "ac") {
    app.ui.clip = t.checked;
    redraw();
  }
  // 匯入：去背強度滑桿放開後重新去背
  if (t.id === "tol") runWithBusy(recutImport).then(redraw);
  // 比較：重視程度滑桿放開後重新排序
  if (/^w[psc]$/.test(t.id)) renderPage(true);
});

// 滑桿拖動、文字輸入（每動一下就觸發）
document.addEventListener("input", (e) => {
  const t = e.target,
    v = +t.value,
    k = t.id;
  // 試穿微調：大小、長度、角度
  if (/^a[slr]$/.test(k)) {
    app.ui.adj = true;
    app.ui.ad = {
      ...app.ui.ad,
      [{
        as: "s",
        al: "len",
        ar: "r",
      }[k]]: v,
    };
    redraw();
  }
  // 造型：唇色髮色濃淡
  if (k === "lk") {
    app.data.look.k = v;
    saveData();
    redraw();
  }
  // 配件：大小、角度
  if (/^c[sr]$/.test(k) && app.data.acc[app.ui.ak]) {
    app.data.acc[app.ui.ak].adj[k[1]] = v;
    saveData();
    redraw();
  }
  // 居家：家具大小
  if (k === "fs") {
    (app.ui.fa ??= {
      x: 0.5,
      y: 0.82,
      s: 1,
    }).s = v;
    redraw();
  }
  if (k === "tol") app.ui.im.tol = v;
  if (/^w[psc]$/.test(k)) app.ui.w[k[1]] = v;
  // 居家：空間尺寸，改完立刻重算放不放得下
  if (/^s[vnwd]$/.test(k)) {
    app.data.space[
      {
        sv: "view",
        sn: "name",
        sw: "w",
        sd: "d",
      }[k]
    ] = k === "sn" ? t.value : v;
    saveData();
    redraw();
    const i = findItem(app.ui.f);
    if (i) $("#rj").innerHTML = checkRowsHtml(analyzeFit(i).r.filter((x) => /尺寸|安全/.test(x.k)));
  }
  // 企業端儀表板：ROI 假設值，改完只重算試算結果
  if (/^r_/.test(k) && app.ui.roi) {
    app.ui.roi[k.slice(2)] = Math.max(0, v || 0);
    $("#roi").innerHTML = roiHtml();
  }
  // 收藏：搜尋框
  if (k === "sq") {
    app.ui.q = t.value;
    const p = t.selectionStart;
    renderPage(true);
    const n = $("#sq");
    n.focus();
    n.setSelectionRange(p, p);
  }
});

// 拖曳：在預覽圖上拖動衣服、配件或家具
export let dragState;

document.addEventListener("pointerdown", (e) => {
  const s = e.target.closest(".stage.drag");
  if (!s || e.target.closest("button")) return;
  if (app.page === "acc" && !app.data.acc[app.ui.ak]) return;
  e.preventDefault();
  s.setPointerCapture(e.pointerId);
  const r = $("#cv").getBoundingClientRect(),
    cw = $("#cv").width,
    ch = $("#cv").height;
  dragState = {
    x: e.clientX,
    y: e.clientY,
    k: Math.max(cw / r.width, ch / r.height),
    o:
      app.page === "tryon"
        ? {
            dx: 0,
            dy: 0,
            ...app.ui.ad,
          }
        : app.page === "acc"
          ? {
              dx: 0,
              dy: 0,
              ...app.data.acc[app.ui.ak].adj,
            }
          : {
              x: 0.5,
              y: 0.82,
              s: 1,
              ...app.ui.fa,
            },
    cw,
    ch,
  };
});

document.addEventListener("pointermove", (e) => {
  if (!dragState) return;
  const a = (e.clientX - dragState.x) * dragState.k,
    b = (e.clientY - dragState.y) * dragState.k,
    o = dragState.o;
  if (app.page === "tryon")
    app.ui.ad = {
      ...o,
      dx: o.dx + a / dragState.cw,
      dy: o.dy + b / dragState.ch,
    };
  else if (app.page === "acc") {
    const w = (app.photo || app.demo).fw || 100;
    app.data.acc[app.ui.ak].adj = {
      ...o,
      dx: o.dx + a / w,
      dy: o.dy + b / w,
    };
  } else {
    app.ui.mv = true;
    app.ui.fa = {
      ...o,
      x: o.x + a / dragState.cw,
      y: o.y + b / dragState.ch,
    };
  }
  redraw();
});

for (const x of ["pointerup", "pointercancel"])
  document.addEventListener(x, () => {
    if (dragState) {
      dragState = null;
      saveData();
    }
  });
