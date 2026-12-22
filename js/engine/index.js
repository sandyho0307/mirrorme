/**
 * index.js — 影像引擎對外提供的功能。APP 其他地方用 `import * as Engine from "./engine/index.js"` 使用。
 *
 * 所有影像運算都在瀏覽器裡完成，照片不會上傳到任何伺服器。
 */
export {
  makeCanvas,
  imageToCanvas,
  canvasToDataURL,
  shrinkCanvas,
  mainColor,
} from "./canvas-utils.js";
export { setProgress } from "./models.js";
export { analyzePerson } from "./analyze-person.js";
export { composeImage } from "./try-on.js";
export {
  aiRemoveBackground,
  removeBackground,
  extractWornGarment,
  pickOneEarring,
} from "./cutout.js";
export { findProductRegion, cropRegion } from "./screenshot.js";
export { makeDemoPerson, SAMPLE_ART } from "./samples.js";
