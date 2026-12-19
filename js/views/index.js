/**
 * index.js — 所有頁面的集合。每個頁面是一個函式，回傳該頁的 HTML。
 */
import { HOME_VIEWS } from "./home.js";
import { SIMULATE_VIEWS } from "./simulate.js";
import { ITEM_VIEWS } from "./items.js";
import { TWIN_VIEWS } from "./twin.js";
import { ACCOUNT_VIEWS } from "./account.js";
import { BIZ_VIEWS } from "./biz.js";

export const VIEWS = {
  ...HOME_VIEWS,
  ...SIMULATE_VIEWS,
  ...ITEM_VIEWS,
  ...TWIN_VIEWS,
  ...ACCOUNT_VIEWS,
  ...BIZ_VIEWS,
};
