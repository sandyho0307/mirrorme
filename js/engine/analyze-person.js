/**
 * analyze-person.js — 【核心】分析人像：用 MediaPipe 找出肩膀、臀部、手臂、臉部特徵點、嘴唇、頭髮與衣服範圍。
 * 結果是一個物件（程式裡常叫 A），後面的試穿、上色、配件都靠它定位。
 */
import { cropCanvas, getCtx, makeCanvas, maskToCanvas, placeMask } from "./canvas-utils.js";
import { loadModel, reportProgress } from "./models.js";

// MediaPipe 臉部 478 個特徵點中，嘴唇外圈與內圈的編號
export const LIP_OUTER_IDX = [
  61, 185, 40, 39, 37, 0, 267, 269, 270, 409, 291, 375, 321, 405, 314, 17, 84, 181, 91, 146,
];

export const LIP_INNER_IDX = [
  78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308, 324, 318, 402, 317, 14, 87, 178, 88, 95,
];

export let webgl2Supported;

export const hasWebGL2 = () => (webgl2Supported ??= !!makeCanvas(1, 1).getContext("webgl2"));

// 分析人像（照片已轉成畫布 cv）。步驟：
// 1. 姿勢模型 → 肩膀、臀部、手臂、腳踝的位置
// 2. 身體分割模型 → 頭髮、皮膚、臉、衣服各自的範圍
// 3. 臉部模型 → 嘴唇、耳朵、眼睛位置與臉的寬度、傾斜角度
// 4. 頭髮模型 → 更精準的頭髮範圍
export async function analyzePerson(
  cv,
  need = {
    body: true,
    face: true,
  },
) {
  if (!hasWebGL2()) throw Error("這個瀏覽器沒有開啟圖形加速（WebGL），請改用 Chrome 或 Safari");
  const W = cv.width,
    H = cv.height,
    A = {
      w: W,
      h: H,
      src: cv,
      warn: [],
    };
  reportProgress("尋找人物", null);
  const pose = await loadModel("pose"),
    pr = pose.detect(cv),
    P = pr.landmarks?.[0];
  let hb;
  if (P) {
    A.pose = P.map((p) => ({
      x: p.x * W,
      y: p.y * H,
      v: p.visibility ?? 1,
    }));
    const q = A.pose,
      hd = q.slice(0, 11),
      cx = hd.reduce((s, p) => s + p.x, 0) / 11,
      cy = hd.reduce((s, p) => s + p.y, 0) / 11,
      sw = Math.hypot(q[11].x - q[12].x, q[11].y - q[12].y),
      ed = Math.hypot(q[7].x - q[8].x, q[7].y - q[8].y),
      r = Math.max(sw * 0.75, ed * 1.9, H * 0.05);
    hb = {
      x: cx - r,
      y: cy - r * 1.15,
      w: r * 2,
      h: r * 2.3,
    };
    A.sh = [q[12], q[11]].sort((a, b) => a.x - b.x);
    A.hip = [q[24], q[23]].sort((a, b) => a.x - b.x);
    A.arm = [
      [q[13], q[15], q[19]],
      [q[14], q[16], q[20]],
    ];
    if (Math.min(q[11].v, q[12].v) < 0.5 || A.sh[1].x - A.sh[0].x < W * 0.04)
      A.warn.push("肩膀不夠清楚，建議換正面站姿");
  }
  if (!P) A.warn.push("找不到完整身體，衣服位置需要手動調整");
  if (need.body) {
    const s = await loadModel("body");
    reportProgress("辨識衣服與皮膚", null);
    let b = {
      x: 0,
      y: 0,
      w: W,
      h: H,
    };
    if (P) {
      const xs = A.pose.map((p) => p.x),
        ys = A.pose.map((p) => p.y),
        x0 = Math.min(...xs),
        x1 = Math.max(...xs),
        y0 = Math.min(...ys),
        y1 = Math.max(...ys),
        bw = x1 - x0,
        bh = y1 - y0,
        pd = Math.max(bw, bh * 0.5) * 0.3;
      b.x = Math.max(0, x0 - pd);
      b.w = Math.min(W, x1 + pd) - b.x;
      b.y = Math.max(0, y0 - pd * 1.3);
      b.h = Math.min(H, y1 + pd) - b.y;
    }
    const r = s.segment(cropCanvas(cv, b.x, b.y, b.w, b.h, 768)),
      m = r.confidenceMasks.map(maskToCanvas);
    r.close?.();
    A.hair = placeMask(m[1], W, H, b);
    A.skin = placeMask(m[2], W, H, b);
    A.face = placeMask(m[3], W, H, b);
    A.clothes = placeMask(m[4], W, H, b);
  }
  if (need.face) {
    const f = await loadModel("face");
    reportProgress("定位臉部", null);
    const tr = (b) => {
      const fr = f.detect(cropCanvas(cv, b.x, b.y, b.w, b.h)).faceLandmarks?.[0];
      return (
        fr && {
          L: fr.map((p) => ({
            x: b.x + p.x * b.w,
            y: b.y + p.y * b.h,
          })),
          b,
        }
      );
    };
    const full = {
      x: 0,
      y: 0,
      w: W,
      h: H,
    };
    const got = (hb && tr(hb)) || tr(full);
    if (got) setFaceLandmarks(A, got.L);
    else A.warn.push("找不到正面臉部，唇色與配件無法使用");
    if (got) {
      const h = await loadModel("hair");
      reportProgress("辨識頭髮", null);
      const fw = A.fw,
        b = {
          x: A.top.x - fw * 1.7,
          y: A.top.y - fw * 1.2,
          w: fw * 3.4,
          h: fw * 3.9,
        };
      const r = h.segment(cropCanvas(cv, b.x, b.y, b.w, b.h, 640)),
        m = maskToCanvas(r.confidenceMasks[r.confidenceMasks.length - 1]);
      r.close?.();
      const c = placeMask(m, W, H, b);
      if (A.hair) {
        const x = getCtx(c);
        x.globalCompositeOperation = "lighter";
        x.globalAlpha = 0.5;
        x.drawImage(A.hair, 0, 0);
      }
      A.hair = c;
    }
  }
  return A;
}

// 從臉部特徵點整理出嘴唇、耳朵、眼睛、臉寬與傾斜角度
export function setFaceLandmarks(A, L) {
  A.lm = L;
  A.lipO = LIP_OUTER_IDX.map((i) => L[i]);
  A.lipI = LIP_INNER_IDX.map((i) => L[i]);
  A.ears = [L[132], L[361]];
  A.side = [L[234], L[454]];
  A.top = L[10];
  A.chin = L[152];
  A.eyes = [L[33], L[263]];
  A.fw = Math.hypot(L[454].x - L[234].x, L[454].y - L[234].y);
  A.roll = Math.atan2(L[263].y - L[33].y, L[263].x - L[33].x);
  const a = Math.abs(L[1].x - L[234].x),
    b = Math.abs(L[454].x - L[1].x);
  A.yaw = [a / (a + b), b / (a + b)];
}
