/**
 * try-on.js — 【核心・功能 03、11】虛擬試穿：依肩膀與臀部位置，把衣服圖片縮放、旋轉後貼到身上，
 * 再把頭髮、臉、手臂放回衣服前面，並疊上原本衣服的皺褶明暗。配件（耳環、髮箍、眼鏡）依臉部特徵點定位。
 */
import { clamp, dilateMask, getCtx, luminance, makeCanvas, maskWith } from "./canvas-utils.js";
import { applyLook, recolorKeepShading } from "./makeup.js";

// 依臀部高度切出上身或下身的衣服範圍
export function clothingRegion(A, kind) {
  const c = makeCanvas(A.w, A.h),
    x = getCtx(c);
  x.drawImage(A.clothes, 0, 0);
  if (!A.hip) return c;
  const y = (A.hip[0].y + A.hip[1].y) / 2,
    f = A.h * 0.012;
  x.globalCompositeOperation = "destination-in";
  if (kind === "dress") return c;
  const g = x.createLinearGradient(0, y - f, 0, y + f);
  g.addColorStop(0, kind === "top" ? "#000" : "transparent");
  g.addColorStop(1, kind === "top" ? "transparent" : "#000");
  x.fillStyle = g;
  x.fillRect(0, 0, A.w, A.h);
  return c;
}

// 量測衣服圖片：外框，以及軀幹部分的寬度與中心
export function garmentBox(c) {
  const w = c.width,
    h = c.height,
    d = getCtx(c).getImageData(0, 0, w, h).data;
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  for (let y = 0; y < h; y += 2)
    for (let x = 0; x < w; x += 2)
      if (d[(y * w + x) * 4 + 3] > 120) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 <= x0)
    return {
      x: 0,
      y: 0,
      w,
      h,
      t: w * 0.6,
      c: w / 2,
    };
  const ws = [],
    cs = [];
  for (let k = 0.55; k < 0.92; k += 0.06) {
    const y = Math.round(y0 + (y1 - y0) * k);
    let cx = Math.round((x0 + x1) / 2),
      a = cx,
      b = cx;
    while (a > x0 && d[(y * w + a) * 4 + 3] > 100) a--;
    while (b < x1 && d[(y * w + b) * 4 + 3] > 100) b++;
    if (b - a > (x1 - x0) * 0.15) {
      ws.push(b - a);
      cs.push((a + b) / 2);
    }
  }
  const md = (a) => a.sort((p, q) => p - q)[a.length >> 1];
  return {
    x: x0,
    y: y0,
    w: x1 - x0,
    h: y1 - y0,
    t: ws.length ? md(ws) : (x1 - x0) * 0.6,
    c: cs.length ? md(cs) : (x0 + x1) / 2,
  };
}

// 計算衣服要貼在哪裡、放多大、轉幾度：
// 上衣與洋裝以肩寬為準，褲裙以臀寬與腳踝位置為準
export function garmentPose(A, G, kind, adj) {
  const b = G.box || (G.box = garmentBox(G.cv));
  let cx,
    cy,
    s,
    r,
    sy = 1;
  if (A.sh && A.hip) {
    const [S1, S2] = A.sh,
      [H1, H2] = A.hip,
      sw = Math.hypot(S2.x - S1.x, S2.y - S1.y),
      mx = (S1.x + S2.x) / 2,
      my = (S1.y + S2.y) / 2,
      hx = (H1.x + H2.x) / 2,
      hy = (H1.y + H2.y) / 2,
      tor = Math.hypot(hx - mx, hy - my);
    r = Math.atan2(S2.y - S1.y, S2.x - S1.x);
    if (kind === "bottom") {
      const hw = Math.max(Math.hypot(H2.x - H1.x, H2.y - H1.y), sw * 0.55);
      s = (hw * 1.75) / b.w;
      const an = A.pose ? (A.pose[27].y + A.pose[28].y) / 2 : A.h;
      sy = clamp((an - hy + tor * 0.12) / (b.h * s), 0.6, 1.35);
      return {
        x: hx,
        y: hy - tor * 0.14,
        s,
        sy,
        r: Math.atan2(H2.y - H1.y, H2.x - H1.x),
        b,
      };
    }
    s = (sw * 1.42) / b.t;
    const want = tor * (kind === "dress" ? 2.1 : 1.16) + sw * 0.2;
    sy = clamp(want / (b.h * s), 0.78, 1.28);
    cx = mx;
    cy = my - sw * 0.2;
  } else {
    s = (A.w * 0.5) / b.t;
    cx = A.w / 2;
    cy = A.h * 0.3;
    r = 0;
  }
  return {
    x: cx,
    y: cy,
    s,
    sy,
    r,
    b,
  };
}

// 合成最後的試穿圖。o 可包含：garment 衣服、adj 微調、look 唇色髮色、acc 配件、
// colorOnly 只換顏色、clip 是否只貼在原本衣服範圍內
export function composeImage(A, o = {}) {
  const c = makeCanvas(A.w, A.h),
    x = getCtx(c);
  x.drawImage(A.src, 0, 0);
  // 1. 唇色髮色
  if (o.look) applyLook(A, c, o.look);
  // 2. 衣服：先把原本衣服換成新衣服的主色，再把衣服圖片貼上去
  if (o.garment) {
    const G = o.garment,
      ad = {
        dx: 0,
        dy: 0,
        s: 1,
        len: 1,
        r: 0,
        ...o.adj,
      },
      base = makeCanvas(A.w, A.h);
    getCtx(base).drawImage(c, 0, 0);
    if (A.clothes) recolorKeepShading(c, clothingRegion(A, G.kind), G.rgb, 0.96, 0.8);
    if (!o.colorOnly) {
      // 算出衣服的位置、大小、角度，加上使用者的微調
      const p = garmentPose(A, G, G.kind);
      const gl = makeCanvas(A.w, A.h),
        z = getCtx(gl);
      z.save();
      z.translate(p.x + ad.dx * A.w, p.y + ad.dy * A.h);
      z.rotate(p.r + ad.r);
      z.scale(p.s * ad.s, p.s * ad.s * p.sy * ad.len);
      z.imageSmoothingQuality = "high";
      z.drawImage(G.cv, -p.b.c, -p.b.y);
      z.restore();
      // 「貼合身形」：只保留原本衣服範圍（稍微外擴）內的部分
      if (o.clip !== false && A.clothes && A.sh) {
        z.globalCompositeOperation = "destination-in";
        z.drawImage(dilateMask(A.clothes, (A.sh[1].x - A.sh[0].x) * 0.035), 0, 0);
      }
      x.drawImage(gl, 0, 0);
      if (A.clothes) addWrinkles(c, base, A, G, p, ad);
      if (A.face) {
        // 頭髮、臉、脖子、手臂放回衣服前面
        const f = makeCanvas(A.w, A.h),
          y = getCtx(f);
        if (A.hair) y.drawImage(A.hair, 0, 0);
        y.drawImage(A.face, 0, 0);
        if (A.sh && A.skin) {
          const sw = A.sh[1].x - A.sh[0].x,
            nk = makeCanvas(A.w, A.h),
            n = getCtx(nk);
          const my = (A.sh[0].y + A.sh[1].y) / 2,
            mx = (A.sh[0].x + A.sh[1].x) / 2;
          n.beginPath();
          n.ellipse(mx, my - sw * 0.16, sw * 0.27, sw * 0.27, 0, 0, 7);
          n.fill();
          if (A.arm) {
            n.lineWidth = sw * 0.36;
            n.lineCap = n.lineJoin = "round";
            for (const [a, b, e] of A.arm)
              if (b.v > 0.5) {
                n.beginPath();
                n.moveTo(a.x + (b.x - a.x) * 0.25, a.y + (b.y - a.y) * 0.25);
                n.lineTo(b.x, b.y);
                n.lineTo(e.x + (e.x - b.x) * 0.6, e.y + (e.y - b.y) * 0.6);
                n.stroke();
              }
          }
          y.drawImage(maskWith(nk, A.skin), 0, 0);
        }
        x.drawImage(maskWith(base, f), 0, 0);
      }
    }
  }
  // 3. 配件
  for (const a of o.acc || []) drawAccessory(A, x, a);
  return c;
}

// 將原本衣服的皺褶明暗淡淡疊回新衣服
export function addWrinkles(c, base, A, G, p, ad) {
  const s = 0.1,
    w = Math.round(A.w * s),
    h = Math.round(A.h * s),
    a = makeCanvas(w, h),
    q = getCtx(a);
  q.drawImage(base, 0, 0, w, h);
  const m = makeCanvas(w, h),
    mx = getCtx(m);
  mx.drawImage(clothingRegion(A, G.kind), 0, 0, w, h);
  const D = q.getImageData(0, 0, w, h),
    d = D.data,
    e = mx.getImageData(0, 0, w, h).data;
  let t = 0,
    n = 0;
  for (let i = 0; i < d.length; i += 4)
    if (e[i + 3] > 180) {
      t += luminance(d[i], d[i + 1], d[i + 2]);
      n++;
    }
  if (!n) return;
  t /= n;
  for (let i = 0; i < d.length; i += 4) {
    const v = (luminance(d[i], d[i + 1], d[i + 2]) - t) / (t + 30);
    d[i] = d[i + 1] = d[i + 2] = v > 0 ? 255 : 0;
    d[i + 3] = clamp(Math.abs(v) * (v > 0 ? 40 : 95), 0, 48) * (e[i + 3] / 255);
  }
  q.putImageData(D, 0, 0);
  getCtx(c).drawImage(a, 0, 0, A.w, A.h);
}

// 計算配件的位置：耳環在耳垂、髮箍在頭頂、眼鏡在兩眼中間
export function accPose(A, a) {
  const c = a.cv,
    fw = A.fw;
  if (!fw) return [];
  const b = a.box || (a.box = garmentBox(c)),
    ad = {
      dx: 0,
      dy: 0,
      s: 1,
      r: 0,
      ...a.adj,
    },
    cs = Math.cos(A.roll),
    sn = Math.sin(A.roll);
  const up = (k) => ({
    x: A.top.x + sn * fw * k,
    y: A.top.y - cs * fw * k,
  });
  if (a.kind === "ear") {
    const s = ((fw * 0.17) / Math.max(b.w, b.h * 0.45)) * ad.s;
    return A.ears.map((e, i) => ({
      x: e.x + (i ? 1 : -1) * fw * (0.02 + ad.dx) * 1,
      y: e.y + fw * (0.03 + ad.dy),
      s,
      r: A.roll,
      b,
      flip: i === 0,
      ax: 0.5,
      ay: 0,
      hide: A.yaw[i] < 0.24,
    }));
  }
  if (a.kind === "band") {
    const s = ((fw * 1.2) / b.w) * ad.s,
      q = up(0.17);
    return [
      {
        x: q.x + fw * ad.dx,
        y: q.y + fw * ad.dy,
        s,
        r: A.roll + ad.r,
        b,
        ax: 0.5,
        ay: 0.28,
      },
    ];
  }
  const m = {
      x: (A.eyes[0].x + A.eyes[1].x) / 2,
      y: (A.eyes[0].y + A.eyes[1].y) / 2,
    },
    s = ((fw * 1.0) / b.w) * ad.s;
  return [
    {
      x: m.x + fw * ad.dx,
      y: m.y + fw * (0.03 + ad.dy),
      s,
      r: A.roll + ad.r,
      b,
      ax: 0.5,
      ay: 0.5,
    },
  ];
}

// 畫出配件（加一點陰影）
export function drawAccessory(A, x, a) {
  for (const p of accPose(A, a)) {
    if (p.hide) continue;
    x.save();
    x.translate(p.x, p.y);
    x.rotate(p.r);
    x.scale(p.flip ? -p.s : p.s, p.s);
    x.imageSmoothingQuality = "high";
    x.shadowColor = "rgba(40,25,15,.28)";
    x.shadowBlur = A.fw * 0.025;
    x.shadowOffsetY = A.fw * 0.012;
    x.drawImage(a.cv, -(p.b.x + p.b.w * p.ax), -(p.b.y + p.b.h * p.ay));
    x.restore();
  }
}
