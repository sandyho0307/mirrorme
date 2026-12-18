/**
 * index.js — 所有按鈕動作的集合。HTML 裡寫 data-a="名稱"，點下去就會執行這裡同名的函式。
 */
import { COMMON_ACTIONS } from "./common.js";
import { SIMULATE_ACTIONS } from "./simulate.js";
import { ITEM_ACTIONS } from "./items.js";
import { TWIN_ACTIONS } from "./twin.js";
import { ACCOUNT_ACTIONS } from "./account.js";

export const ACTIONS = {
  ...COMMON_ACTIONS,
  ...SIMULATE_ACTIONS,
  ...ITEM_ACTIONS,
  ...TWIN_ACTIONS,
  ...ACCOUNT_ACTIONS,
};
