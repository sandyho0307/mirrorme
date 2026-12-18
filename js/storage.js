/**
 * storage.js — 存檔：把 app.data 存進瀏覽器的 IndexedDB。沒有伺服器，資料只在這台裝置上。
 */
import { app } from "./state.js";

// 開啟瀏覽器內建的資料庫
export const openDB = () =>
  new Promise((ok, no) => {
    const r = indexedDB.open("mirrorme", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => no(r.error);
  });

// 在資料庫裡執行一次讀或寫
export const dbRun = async (m, f) => {
  const d = await openDB();
  return new Promise((ok, no) => {
    const t = d.transaction("kv", m),
      q = f(t.objectStore("kv"));
    t.oncomplete = () => {
      ok(q.result);
      d.close();
    };
    t.onerror = () => no(t.error);
  });
};

export let saveTimer;

// 存檔。會等 0.25 秒再存，連續修改時只存最後一次。
// 沒有同意「記住照片」時，照片不會被存下來。
export const saveData = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const c = {
      ...app.data,
      person: app.data.consent.photo ? app.data.person : null,
      room: app.data.consent.space ? app.data.room : null,
    };
    dbRun("readwrite", (s) => s.put(c, "state")).catch(() => {});
  }, 250);
};

// 取消還沒執行的存檔（刪除全部資料時用）
export const cancelSave = () => clearTimeout(saveTimer);
