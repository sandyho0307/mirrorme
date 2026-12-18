/**
 * config.js — 固定的選項與文字：商品類別、風格、色系、唇色髮色等。要新增選項改這裡就好。
 */
export const CATEGORY_NAMES = {
  top: "上衣",
  bottom: "褲裙",
  dress: "洋裝",
  ear: "耳環",
  band: "髮箍",
  glass: "眼鏡",
  furn: "家具",
  app: "家電",
};

export const WEAR_CATS = ["top", "bottom", "dress"];

export const ACC_CATS = ["ear", "band", "glass"];

export const ROOM_CATS = ["furn", "app"];

export const STYLES = ["簡約", "休閒", "正式", "甜美", "街頭", "復古"];

export const COLOR_TAGS = ["低飽和", "大地色", "黑白灰", "明亮色", "粉嫩色"];

export const FIT_TYPES = ["偏寬鬆", "合身", "修身"];

export const LIP_COLORS = [
  ["原色", null],
  ["奶茶", [184, 122, 102]],
  ["玫瑰", [185, 74, 98]],
  ["珊瑚", [224, 104, 82]],
  ["正紅", [176, 34, 44]],
];

export const HAIR_COLORS = [
  ["原色", null],
  ["深棕", [92, 62, 48]],
  ["奶茶棕", [158, 112, 80]],
  ["霧灰", [142, 141, 146]],
  ["酒紅", [116, 42, 54]],
];

export const STATUS_LABEL = {
  ok: "符合",
  mid: "留意",
  no: "不符",
  q: "待確認",
};
