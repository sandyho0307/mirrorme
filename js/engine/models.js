/**
 * models.js — 下載並啟動 Google MediaPipe 模型（姿勢、身體分割、臉部特徵、頭髮），
 * 以及商品去背用的 U²-Net-p 模型（用 onnxruntime-web 執行）。
 * 模型檔以 base64 文字檔存放在 models/ 資料夾，邊下載邊解碼，並回報下載進度。
 */
import { FaceLandmarker, ImageSegmenter, PoseLandmarker } from "../../models/vision.js";

export const MODEL_BASE_URL = new URL("../../models/", import.meta.url).href;

export const loadedModels = {};

export let reportProgress = () => {};

// 設定下載進度要顯示在哪裡
export const setProgress = (f) => (reportProgress = f);

export const MODEL_BYTES = {
  "face.bin": 3758596,
  "hair.bin": 781618,
  "body.bin": 16371837,
  "pose.bin": 5777746,
  "vision_wasm_internal.wasm": 14754812,
  "u2netp.bin": 4574861,
  "onnxruntime.wasm": 14848852,
};

export const MODEL_LABELS = {
  "face.bin": "臉部特徵",
  "hair.bin": "頭髮範圍",
  "body.bin": "衣服與皮膚範圍",
  "pose.bin": "身體姿勢",
  "vision_wasm_internal.wasm": "影像辨識核心",
  "u2netp.bin": "商品去背",
  "onnxruntime.wasm": "去背執行核心",
};

// 每個模型檔拆成幾份。GitHub 網頁上傳有單檔大小限制，所以大檔案切成每份約 5 MB，
// 例如 body.bin 存成 body-1.txt ～ body-5.txt，下載時再依序接回來。
export const MODEL_PARTS = {
  "face.bin": 2,
  "hair.bin": 1,
  "body.bin": 5,
  "pose.bin": 2,
  "vision_wasm_internal.wasm": 3,
  "u2netp.bin": 2,
  "onnxruntime.wasm": 3,
};

// 第 i 份的檔名：.bin 模型是 base64 文字檔（-i.txt），wasm 是原始二進位檔（-i.bin）
const partName = (f, i) =>
  f.endsWith(".bin") ? f.replace(".bin", `-${i}.txt`) : f.replace(".wasm", `-${i}.bin`);

// 下載一個模型檔（依序下載每一份），邊下載邊解碼並回報進度
export async function downloadModel(f) {
  const tx = f.endsWith(".bin"); // base64 文字檔要解碼
  const out = new Uint8Array(MODEL_BYTES[f]);
  let n = 0,
    rest = ""; // base64 每 4 個字元一組，沒湊滿的留到下一段
  const td = new TextDecoder("latin1"),
    add = (v) => {
      if (n + v.length > out.length) throw Error("模型檔案大小不符");
      out.set(v, n);
      n += v.length;
    };
  for (let part = 1; part <= MODEL_PARTS[f]; part++) {
    const r = await fetch(MODEL_BASE_URL + partName(f, part));
    if (!r.ok) throw Error("模型下載失敗，請檢查網路：" + MODEL_LABELS[f]);
    const rd = r.body.getReader();
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      if (!tx) add(value);
      else {
        const s = rest + td.decode(value),
          k = s.length - (s.length % 4);
        rest = s.slice(k);
        for (let i = 0; i < k; i += 32768) {
          const q = atob(s.slice(i, Math.min(k, i + 32768))),
            u = new Uint8Array(q.length);
          for (let j = 0; j < q.length; j++) u[j] = q.charCodeAt(j);
          add(u);
        }
      }
      reportProgress(`下載${MODEL_LABELS[f]}模型`, n / MODEL_BYTES[f]);
    }
  }
  if (n !== out.length) throw Error("模型下載不完整，請重新整理再試");
  return out;
}

export let filesetPromise;

// 載入 MediaPipe 的核心程式（WebAssembly），只載一次
export const getFileset = () =>
  (filesetPromise ??= (async () => {
    const b = await downloadModel("vision_wasm_internal.wasm");
    return {
      wasmLoaderPath: MODEL_BASE_URL + "vision_wasm_internal.js",
      wasmBinaryPath: await (async () => {
        const u = URL.createObjectURL(
          new Blob([b], {
            type: "application/wasm",
          }),
        );
        // 下載好的 wasm 放進記憶體，給 MediaPipe 一個指向它的網址
        return u;
      })(),
    };
  })().catch((e) => {
    filesetPromise = null;
    throw e;
  }));

// 四個模型的建立方式
export const MODEL_FACTORY = {
  face: (f, b) =>
    FaceLandmarker.createFromOptions(f, {
      baseOptions: {
        modelAssetBuffer: b,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      numFaces: 1,
      minFaceDetectionConfidence: 0.35,
    }),
  pose: (f, b) =>
    PoseLandmarker.createFromOptions(f, {
      baseOptions: {
        modelAssetBuffer: b,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      numPoses: 1,
    }),
  hair: (f, b) =>
    ImageSegmenter.createFromOptions(f, {
      baseOptions: {
        modelAssetBuffer: b,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    }),
  body: (f, b) =>
    ImageSegmenter.createFromOptions(f, {
      baseOptions: {
        modelAssetBuffer: b,
        delegate: "CPU",
      },
      runningMode: "IMAGE",
      outputConfidenceMasks: true,
      outputCategoryMask: false,
    }),
};

// 取得模型（第一次用到時才下載）
export const loadModel = (k) =>
  (loadedModels[k] ??= (async () =>
    MODEL_FACTORY[k](await getFileset(), await downloadModel(k + ".bin")))().catch((e) => {
    loadedModels[k] = null;
    throw e;
  }));

// 取得 AI 去背模型（U²-Net-p）。第一次用到時才下載，所以不影響 APP 開啟速度
export const loadCutoutModel = () =>
  (loadedModels.u2netp ??= (async () => {
    const ort = await import("../../models/onnxruntime.js");
    ort.env.wasm.wasmBinary = await downloadModel("onnxruntime.wasm");
    // GitHub Pages 不能設定多執行緒需要的 COOP／COEP 標頭，所以固定用單執行緒
    ort.env.wasm.numThreads = 1;
    const model = await downloadModel("u2netp.bin");
    reportProgress("啟動 AI 去背", null);
    const session = await ort.InferenceSession.create(model, {
      executionProviders: ["wasm"],
    });
    return { ort, session };
  })().catch((e) => {
    loadedModels.u2netp = null;
    throw e;
  }));
