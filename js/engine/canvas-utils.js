/**
 * canvas-utils.js — Canvas 繪圖小工具：建立畫布、讀圖片、裁切、遮罩、取主色。
 */
// 建立一張指定大小的空白畫布
export const makeCanvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

export const getCtx = (c) =>
  c.getContext("2d", {
    willReadFrequently: true,
  });

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// 把圖片（檔案或網址）讀成畫布，太大會縮小到 max 像素
export async function imageToCanvas(src, max = 1100) {
  let im;
  if (src instanceof Blob) {
    try {
      im = await createImageBitmap(src, {
        imageOrientation: "from-image",
      });
    } catch {
      im = await loadImg(URL.createObjectURL(src));
    }
  } else im = typeof src === "string" ? await loadImg(src) : src;
  const s = Math.min(1, max / Math.max(im.width, im.height)),
    c = makeCanvas(im.width * s, im.height * s);
  const x = getCtx(c);
  x.imageSmoothingQuality = "high";
  x.drawImage(im, 0, 0, c.width, c.height);
  return c;
}

export const loadImg = (u) =>
  new Promise((ok, no) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = () => no(Error("這張圖片讀不出來，請換成 JPG 或 PNG"));
    i.src = u;
  });

// 裁出一塊區域並放大，讓模型看得更清楚
export const cropCanvas = (c, x, y, w, h, max = 900) => {
  const s = Math.min(1.6, max / Math.max(w, h)),
    o = makeCanvas(w * s, h * s),
    k = getCtx(o);
  k.fillStyle = "#fff";
  k.fillRect(0, 0, o.width, o.height);
  k.imageSmoothingQuality = "high";
  k.drawImage(c, -x * s, -y * s, c.width * s, c.height * s);
  return o;
};

// 把模型輸出的機率遮罩轉成透明度畫布
export function maskToCanvas(m) {
  const a = m.getAsFloat32Array(),
    c = makeCanvas(m.width, m.height),
    x = getCtx(c),
    d = x.createImageData(c.width, c.height);
  for (let i = 0; i < a.length; i++) d.data[i * 4 + 3] = clamp(a[i], 0, 1) * 255;
  x.putImageData(d, 0, 0);
  return c;
}

// 把裁切區算出來的遮罩放回原圖位置
export const placeMask = (m, W, H, b) => {
  const c = makeCanvas(W, H),
    x = getCtx(c);
  x.imageSmoothingQuality = "high";
  x.drawImage(m, b.x, b.y, b.w, b.h);
  return c;
};

// 顏色的亮度
export const luminance = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;

export const tracePath = (x, p) => {
  p.forEach((q, i) => (i ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)));
  x.closePath();
};

// 把遮罩往外擴一點
export const dilateMask = (m, r) => {
  const c = makeCanvas(m.width, m.height),
    x = getCtx(c);
  for (let i = 0; i < 8; i++) x.drawImage(m, Math.cos(i * 0.785) * r, Math.sin(i * 0.785) * r);
  x.drawImage(m, 0, 0);
  return c;
};

// 用 b 的形狀裁切 a
export const maskWith = (a, b, op = "destination-in") => {
  const c = makeCanvas(a.width, a.height),
    x = getCtx(c);
  x.drawImage(a, 0, 0);
  x.globalCompositeOperation = op;
  x.drawImage(b, 0, 0);
  return c;
};

// 找出圖片的主要顏色（出現最多的顏色群）
export function mainColor(c) {
  const s = 64,
    o = makeCanvas(s, s),
    x = getCtx(o);
  x.drawImage(c, 0, 0, s, s);
  const d = x.getImageData(0, 0, s, s).data,
    B = {};
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 220) continue;
    const k = (d[i] >> 5) + "_" + (d[i + 1] >> 5) + "_" + (d[i + 2] >> 5),
      b = (B[k] ??= [0, 0, 0, 0]);
    b[0] += d[i];
    b[1] += d[i + 1];
    b[2] += d[i + 2];
    b[3]++;
  }
  const v = Object.values(B).sort((a, b) => b[3] - a[3]);
  if (!v[0]) return [150, 150, 150];
  const q = v[0].map((z, i, o) => z / o[3]),
    t = v.filter(
      (b) => Math.hypot(b[0] / b[3] - q[0], b[1] / b[3] - q[1], b[2] / b[3] - q[2]) < 58,
    ),
    n = t.reduce((s, b) => s + b[3], 0);
  return [0, 1, 2].map((k) => Math.round(t.reduce((s, b) => s + b[k], 0) / n));
}

export const canvasToDataURL = (c, png) =>
  png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", 0.88);

// 縮小畫布到最長邊不超過 max
export const shrinkCanvas = (c, max) => {
  const s = Math.min(1, max / Math.max(c.width, c.height)),
    o = makeCanvas(c.width * s, c.height * s),
    x = getCtx(o);
  x.imageSmoothingQuality = "high";
  x.drawImage(c, 0, 0, o.width, o.height);
  return o;
};
