/**
 * samples.js — 示範素材：用程式畫出的示範人像、示範商品與示範客廳（不是真人照片）。
 */
import { getCtx, loadImg, makeCanvas, tracePath } from "./canvas-utils.js";

// 畫出示範人像，並直接給出身體各部位位置（不需要跑辨識模型）
export function makeDemoPerson() {
  const W = 640,
    H = 960,
    A = {
      w: W,
      h: H,
      warn: [],
      demo: true,
    },
    cx = 320,
    layer = (f) => {
      const c = makeCanvas(W, H),
        x = getCtx(c);
      f(x);
      return c;
    };
  const hairB = (x) => {
      x.beginPath();
      x.moveTo(236, 372);
      x.bezierCurveTo(206, 250, 212, 92, 320, 90);
      x.bezierCurveTo(428, 92, 434, 250, 404, 372);
      x.bezierCurveTo(380, 392, 260, 392, 236, 372);
      x.fill();
    },
    fringe = (x) => {
      x.beginPath();
      x.moveTo(250, 232);
      x.bezierCurveTo(238, 150, 272, 118, 320, 118);
      x.bezierCurveTo(368, 118, 402, 150, 390, 232);
      x.bezierCurveTo(384, 196, 366, 174, 342, 160);
      x.bezierCurveTo(312, 186, 268, 192, 250, 232);
      x.fill();
    },
    top = (x) => {
      x.beginPath();
      x.moveTo(284, 342);
      x.bezierCurveTo(296, 376, 344, 376, 356, 342);
      x.bezierCurveTo(400, 354, 436, 362, 452, 392);
      x.bezierCurveTo(474, 440, 492, 520, 500, 600);
      x.lineTo(446, 612);
      x.bezierCurveTo(438, 560, 428, 520, 418, 486);
      x.bezierCurveTo(420, 560, 424, 620, 428, 690);
      x.bezierCurveTo(370, 704, 270, 704, 212, 690);
      x.bezierCurveTo(216, 620, 220, 560, 222, 486);
      x.bezierCurveTo(212, 520, 202, 560, 194, 612);
      x.lineTo(140, 600);
      x.bezierCurveTo(148, 520, 166, 440, 188, 392);
      x.bezierCurveTo(204, 362, 240, 354, 284, 342);
      x.fill();
    },
    pants = (x) => {
      x.beginPath();
      x.moveTo(216, 676);
      x.lineTo(424, 676);
      x.bezierCurveTo(438, 780, 434, 880, 430, 980);
      x.lineTo(334, 980);
      x.lineTo(321, 778);
      x.lineTo(306, 980);
      x.lineTo(210, 980);
      x.bezierCurveTo(206, 880, 202, 780, 216, 676);
      x.fill();
    },
    face = (x) => {
      x.beginPath();
      x.ellipse(cx, 226, 66, 86, 0, 0, 7);
      x.fill();
      for (const k of [-1, 1]) {
        x.beginPath();
        x.ellipse(cx + k * 67, 236, 10, 17, 0, 0, 7);
        x.fill();
      }
    },
    arms = (x) => {
      for (const k of [-1, 1]) {
        x.beginPath();
        x.moveTo(cx + k * 128, 600);
        x.lineTo(cx + k * 176, 594);
        x.bezierCurveTo(cx + k * 182, 640, cx + k * 184, 672, cx + k * 176, 700);
        x.bezierCurveTo(cx + k * 168, 722, cx + k * 146, 720, cx + k * 142, 700);
        x.fill();
      }
      x.beginPath();
      x.moveTo(294, 290);
      x.lineTo(346, 290);
      x.lineTo(352, 346);
      x.bezierCurveTo(342, 370, 298, 370, 288, 346);
      x.fill();
    };
  for (const [n, f] of [
    ["hairBk", hairB],
    ["skin", arms],
    ["pants", pants],
    ["topM", top],
    ["face", face],
    ["hairFr", fringe],
  ])
    A[n] = layer(f);
  const c = makeCanvas(W, H),
    x = getCtx(c),
    bg = x.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#ECE7DE");
  bg.addColorStop(1, "#D9D2C5");
  x.fillStyle = bg;
  x.fillRect(0, 0, W, H);
  x.fillStyle = "rgba(120,105,85,.13)";
  x.beginPath();
  x.ellipse(350, 520, 210, 420, 0, 0, 7);
  x.fill();
  const tint = (m, a, b, k) => {
    const t = makeCanvas(W, H),
      y = getCtx(t),
      g = y.createLinearGradient(140, 0, 500, 0);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    y.drawImage(m, 0, 0);
    y.globalCompositeOperation = "source-in";
    y.fillStyle = g;
    y.fillRect(0, 0, W, H);
    y.globalCompositeOperation = "source-atop";
    k?.(y);
    x.drawImage(t, 0, 0);
  };
  const soft = (y, col, w, ps) => {
    y.strokeStyle = col;
    y.lineCap = "round";
    for (let i = 4; i > 0; i--) {
      y.globalAlpha = 0.13;
      y.lineWidth = (w * i) / 2;
      y.beginPath();
      for (const p of ps) {
        y.moveTo(p[0], p[1]);
        y.quadraticCurveTo(p[2], p[3], p[4], p[5]);
      }
      y.stroke();
    }
    y.globalAlpha = 1;
  };
  tint(A.hairBk, "#4D403C", "#342B29", (y) =>
    soft(y, "#7a665e", 6, [
      [252, 160, 240, 260, 250, 370],
      [388, 160, 402, 260, 392, 370],
    ]),
  );
  tint(A.skin, "#E3B79C", "#CF9E83", (y) => {
    y.fillStyle = "rgba(140,85,65,.32)";
    y.beginPath();
    y.ellipse(cx, 300, 58, 34, 0, 0, 7);
    y.fill();
  });
  tint(A.pants, "#50636C", "#394951", (y) =>
    soft(y, "#24323a", 8, [
      [321, 700, 318, 740, 321, 800],
      [262, 700, 250, 820, 262, 960],
      [386, 700, 396, 820, 384, 960],
    ]),
  );
  tint(A.topM, "#B4C4BC", "#8FA69C", (y) => {
    soft(y, "#5f786d", 9, [
      [222, 470, 232, 560, 214, 690],
      [418, 470, 408, 560, 428, 690],
      [262, 610, 310, 640, 372, 622],
      [196, 430, 178, 520, 170, 600],
      [448, 430, 466, 520, 474, 600],
    ]);
    soft(y, "#dfe9e4", 7, [
      [270, 420, 262, 500, 272, 580],
      [176, 470, 166, 530, 160, 590],
    ]);
    y.strokeStyle = "rgba(70,95,85,.5)";
    y.lineWidth = 3;
    y.beginPath();
    y.moveTo(284, 348);
    y.bezierCurveTo(296, 384, 344, 384, 356, 348);
    y.stroke();
  });
  tint(A.face, "#EBC3A9", "#D9AA8F", (y) => {
    y.fillStyle = "rgba(214,120,100,.2)";
    for (const k of [-1, 1]) {
      y.beginPath();
      y.ellipse(cx + k * 38, 258, 17, 11, 0, 0, 7);
      y.fill();
    }
  });
  tint(A.hairFr, "#54463F", "#3A302D", (y) =>
    soft(y, "#8b766c", 5, [
      [270, 200, 290, 160, 336, 146],
      [372, 206, 376, 170, 350, 148],
    ]),
  );
  x.fillStyle = "#3a302d";
  for (const k of [-1, 1]) {
    x.beginPath();
    x.ellipse(cx + k * 27, 228, 6, 7.5, 0, 0, 7);
    x.fill();
    x.fillStyle = "#fff";
    x.beginPath();
    x.arc(cx + k * 27 + 2, 225, 1.9, 0, 7);
    x.fill();
    x.strokeStyle = "#4a3c37";
    x.lineWidth = 4;
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(cx + k * 15, 207);
    x.quadraticCurveTo(cx + k * 28, 199, cx + k * 41, 207);
    x.stroke();
    x.fillStyle = "#3a302d";
  }
  x.strokeStyle = "rgba(150,95,75,.65)";
  x.lineWidth = 2.6;
  x.beginPath();
  x.moveTo(321, 234);
  x.quadraticCurveTo(329, 256, 317, 259);
  x.stroke();
  const P = (a) =>
      a.map(([u, v]) => ({
        x: u,
        y: v,
      })),
    lo = P([
      [298, 279],
      [306, 273],
      [313, 270],
      [320, 273],
      [327, 270],
      [334, 273],
      [342, 279],
      [335, 288],
      [327, 293],
      [320, 294],
      [313, 293],
      [305, 288],
    ]),
    li = P([
      [302, 279.4],
      [320, 279],
      [338, 279.4],
      [320, 281],
    ]);
  x.fillStyle = "#BB7F76";
  x.beginPath();
  tracePath(x, lo);
  x.fill();
  x.strokeStyle = "rgba(110,55,55,.6)";
  x.lineWidth = 1.8;
  x.beginPath();
  x.moveTo(301, 279);
  x.quadraticCurveTo(320, 284, 339, 279);
  x.stroke();
  A.src = c;
  A.clothes = layer((y) => {
    pants(y);
    top(y);
  });
  A.hair = layer((y) => {
    y.drawImage(A.hairBk, 0, 0);
    y.globalCompositeOperation = "destination-out";
    face(y);
    arms(y);
    top(y);
    y.globalCompositeOperation = "source-over";
    fringe(y);
  });
  A.sh = P([
    [206, 392],
    [434, 392],
  ]);
  A.hip = P([
    [256, 690],
    [384, 690],
  ]);
  A.pose = Array.from(
    {
      length: 33,
    },
    () => ({
      x: 0,
      y: 0,
      v: 0,
    }),
  );
  A.pose[27] = {
    x: 264,
    y: 1120,
    v: 1,
  };
  A.pose[28] = {
    x: 376,
    y: 1120,
    v: 1,
  };
  A.lipO = lo;
  A.lipI = li;
  A.ears = P([
    [253, 250],
    [387, 250],
  ]);
  A.side = P([
    [252, 228],
    [388, 228],
  ]);
  A.top = {
    x: 320,
    y: 148,
  };
  A.eyes = P([
    [278, 228],
    [362, 228],
  ]);
  A.fw = 136;
  A.roll = 0;
  A.yaw = [0.5, 0.5];
  A.lm = [];
  return A;
}

export const svgToCanvas = async (w, h, b) => {
  const i = await loadImg(
    "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${b}</svg>`,
      ),
  );
  const c = makeCanvas(w, h);
  getCtx(c).drawImage(i, 0, 0);
  return c;
};

export const knitTopSvg = (a, b, ex = "") =>
  `<defs><linearGradient id="g"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><pattern id="p" width="9" height="12" patternUnits="userSpaceOnUse"><path d="M0,0 L4.5,6 L9,0 M0,12 L4.5,18 L9,12" fill="none" stroke="#000" stroke-opacity=".08" stroke-width="1.6"/></pattern><clipPath id="c"><path d="M196,34 C214,78 306,78 324,34 C366,48 398,58 416,92 C450,170 474,270 490,372 L424,392 C412,322 400,270 388,226 C390,320 394,410 398,486 C330,500 190,500 122,486 C126,410 130,320 132,226 C120,270 108,322 96,392 L30,372 C46,270 70,170 104,92 C122,58 154,48 196,34Z"/></clipPath></defs><g clip-path="url(#c)"><rect width="520" height="520" fill="url(#g)"/>${ex}<rect width="520" height="520" fill="url(#p)"/><path d="M132,230 C142,320 130,410 124,490 M388,230 C378,320 390,410 396,490 M190,400 C240,430 300,424 340,404" fill="none" stroke="#000" stroke-opacity=".1" stroke-width="12"/><path d="M118,468 H402 V500 H118Z M26,352 L98,374 V398 L26,378Z M494,352 L422,374 V398 L494,378Z" fill="#000" fill-opacity=".09"/></g><path d="M196,34 C214,78 306,78 324,34" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="13"/>`;

// 示範商品與示範客廳的圖片（SVG 向量圖）
export const SAMPLE_ART = {
  beige: () => svgToCanvas(520, 520, knitTopSvg("#DCC29C", "#C5A67C")),
  stripe: () =>
    svgToCanvas(
      520,
      520,
      knitTopSvg(
        "#F3F0E8",
        "#DDD8CC",
        Array.from(
          {
            length: 11,
          },
          (_, i) => `<rect y="${112 + i * 36}" width="520" height="14" fill="#34506B"/>`,
        ).join(""),
      ),
    ),
  gray: () => svgToCanvas(520, 520, knitTopSvg("#A9AFB2", "#8B9296")),
  jeans: () =>
    svgToCanvas(
      360,
      620,
      '<defs><linearGradient id="j"><stop stop-color="#44617F"/><stop offset="1" stop-color="#2E4661"/></linearGradient></defs><path d="M60,20 H300 C322,200 318,420 312,606 H196 L180,210 L164,606 H48 C42,420 38,200 60,20Z" fill="url(#j)"/><path d="M58,44 H302 M180,24 V150 M76,54 C80,92 104,100 122,102 M284,54 C280,92 256,100 238,102" fill="none" stroke="#C9A062" stroke-width="3" stroke-dasharray="7 4"/><circle cx="180" cy="34" r="7" fill="#C9A062"/>',
    ),
  pearl: () =>
    svgToCanvas(
      120,
      190,
      '<defs><radialGradient id="r" cx=".36" cy=".3"><stop stop-color="#fff"/><stop offset=".55" stop-color="#F3EBDD"/><stop offset="1" stop-color="#BBAA90"/></radialGradient></defs><circle cx="60" cy="24" r="13" fill="#D8B46A"/><path d="M60,36 V72" stroke="#C39B4C" stroke-width="6"/><circle cx="60" cy="122" r="50" fill="url(#r)"/>',
    ),
  band: () =>
    svgToCanvas(
      520,
      330,
      '<defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#9CC2B2"/><stop offset=".5" stop-color="#6E9A8A"/><stop offset="1" stop-color="#4E7568"/></linearGradient></defs><path d="M22,310 C10,120 120,20 260,20 C400,20 510,120 498,310 C496,324 474,324 470,310 C468,170 384,92 260,92 C136,92 52,170 50,310 C46,324 24,324 22,310Z" fill="url(#b)"/><path d="M60,150 C110,70 190,42 260,42" fill="none" stroke="#fff" stroke-opacity=".4" stroke-width="10" stroke-linecap="round"/>',
    ),
  glass: () =>
    svgToCanvas(
      520,
      190,
      '<g fill="#fff" fill-opacity=".16" stroke="#4A3426" stroke-width="15"><rect x="34" y="28" width="196" height="136" rx="62"/><rect x="290" y="28" width="196" height="136" rx="62"/></g><path d="M230,82 C248,62 272,62 290,82 M34,76 L6,66 M486,76 L514,66" fill="none" stroke="#4A3426" stroke-width="15" stroke-linecap="round"/>',
    ),
  sofa: () =>
    svgToCanvas(
      760,
      340,
      '<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#D3B48F"/><stop offset="1" stop-color="#AD8A63"/></linearGradient></defs><path d="M90,300 V330 M670,300 V330" stroke="#5b4332" stroke-width="18"/><rect x="80" y="24" width="600" height="200" rx="46" fill="url(#s)"/><path d="M280,40 V190 M480,40 V190" stroke="#000" stroke-opacity=".12" stroke-width="7"/><rect x="70" y="166" width="620" height="142" rx="26" fill="#C4A27A"/><path d="M276,170 V236 M484,170 V236 M76,238 H684" stroke="#000" stroke-opacity=".14" stroke-width="7"/><rect x="18" y="112" width="104" height="200" rx="44" fill="#CBA981"/><rect x="638" y="112" width="104" height="200" rx="44" fill="#B8946B"/>',
    ),
  fryer: () =>
    svgToCanvas(
      320,
      370,
      '<rect x="22" y="14" width="276" height="336" rx="66" fill="#3D524E"/><rect x="58" y="44" width="204" height="84" rx="22" fill="#1D2F2C"/><circle cx="112" cy="86" r="19" fill="#9FB9AF"/><path d="M160,86 H228" stroke="#9FB9AF" stroke-width="9" stroke-linecap="round"/><rect x="52" y="152" width="216" height="158" rx="28" fill="#2C403C"/><rect x="138" y="184" width="44" height="92" rx="20" fill="#B9CBC4"/><path d="M60,350 H110 M210,350 H260" stroke="#1D2F2C" stroke-width="18" stroke-linecap="round"/>',
    ),
  room: () =>
    svgToCanvas(
      960,
      720,
      '<defs><linearGradient id="w" x2="0" y2="1"><stop stop-color="#F6EFE4"/><stop offset="1" stop-color="#E9DDCB"/></linearGradient><linearGradient id="f" x2="0" y2="1"><stop stop-color="#BF9A73"/><stop offset="1" stop-color="#D6B48C"/></linearGradient></defs><rect width="960" height="500" fill="url(#w)"/><rect y="492" width="960" height="228" fill="url(#f)"/><path d="M0,560 H960 M0,640 H960 M150,492 L60,720 M400,492 L372,720 M620,492 L660,720 M840,492 L930,720" stroke="#8f6c49" stroke-opacity=".32" stroke-width="3"/><rect y="478" width="960" height="18" fill="#fff"/><rect x="86" y="84" width="270" height="250" fill="#fff"/><rect x="100" y="98" width="115" height="222" fill="#BFDCE3"/><rect x="227" y="98" width="115" height="222" fill="#CDE5EA"/><path d="M100,270 C150,230 190,270 215,250 V320 H100Z M227,250 C270,270 300,230 342,262 V320 H227Z" fill="#9DBFA3"/><rect x="600" y="110" width="170" height="126" fill="#fff" stroke="#8A6B50" stroke-width="10"/><path d="M620,216 L668,160 L700,194 L724,172 L752,216Z" fill="#7FA092"/><path d="M878,492 V300" stroke="#6d5a49" stroke-width="10"/><path d="M828,304 L852,214 H906 L930,304Z" fill="#F2D9A6"/><ellipse cx="878" cy="494" rx="44" ry="9" fill="#6d5a49"/>',
    ),
};
