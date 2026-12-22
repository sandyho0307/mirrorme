# MirrorMe 試穿鏡

商業數據分析期末報告的 APP 原型。上傳自己的照片和商品圖片，就能預覽衣服穿在身上的樣子、換唇色髮色、試戴配件、擺放家具，並看適配分析、比較、收藏與購後回饋。

- 純網頁 APP，手機和電腦的瀏覽器都能開
- 影像辨識使用 Google 開源的 **MediaPipe**，直接在瀏覽器裡執行：**不需要付費 API，照片也不會上傳**
- 商品去背使用開源的 **U²-Net-p** 模型，以 **onnxruntime-web** 在瀏覽器裡執行，商品圖片同樣不會上傳
- 資料存在瀏覽器的 IndexedDB，沒有後端伺服器

---

## 一、上傳到 GitHub 並開啟網址

GitHub 網頁一次上傳太多、太大的檔案會失敗，所以**分兩次上傳**：

1. 打開 repo 頁面 → **Add file → Upload files**
2. **第一次**：拖 `index.html`、`README.md`、`css`、`js` 進去 → 等清單跑完 → 按 **Commit changes**
3. **第二次**：再按一次 Add file → Upload files，只拖 `models` 資料夾 → 等清單跑完 → 按 **Commit changes**
   （如果 models 還是失敗，就把 models 裡的檔案分成兩三批上傳。不要拖外層的 `mirrorme` 資料夾）
4. 到 **Settings → Pages**，Source 選 **Deploy from a branch**，Branch 選 **main**、資料夾選 **/(root)**，按 **Save**
5. 等 1～2 分鐘，網址會是：`https://<你的帳號>.github.io/mirrorme/`

> 第一次用自己的照片時要下載約 50 MB 的模型，第一次匯入商品圖片時要另外下載約 21 MB 的去背模型。**報告前請先用同一台手機或電腦打開一次**，之後就會快很多。

### 兩個入口

| 入口 | 網址 | 給誰看 |
|---|---|---|
| 消費者端 | `https://<你的帳號>.github.io/mirrorme/` | 一般使用者：試穿、分析、收藏、分身 |
| 企業端 | `https://<你的帳號>.github.io/mirrorme/#biz` | 品牌與電商：購後回饋儀表板、ROI 試算 |

Demo 版沒有後端，兩個入口在同一支手機上讀的是同一份資料：在消費者端填的購後回饋，企業端的「只看真實回饋」會看得到。正式版會改成企業帳號登入，品牌只能看自家商品的匿名彙總數據。

## 二、在自己電腦上執行

這個 APP 一定要透過伺服器開啟，**直接點兩下 `index.html` 不會動**（瀏覽器不允許直接讀取本機的模型檔）。

- **VS Code**：安裝「Live Server」外掛 → 在 `index.html` 按右鍵 → **Open with Live Server**
- **或用指令**：在這個資料夾執行 `python -m http.server 8000`，再打開 `http://localhost:8000`

---

## 三、檔案在哪裡

```
index.html            網頁本體（只有骨架，內容由 js 產生）
css/style.css         所有樣式（顏色、按鈕、版面）
models/               MediaPipe、U²-Net-p 模型與核心程式（不需要修改；大檔案已切成每份約 5 MB，例如 body-1.txt～body-5.txt）
js/
  main.js             程式入口：讀取資料、顯示第一頁
  state.js            ★ 全部共用的狀態。先看這個，就知道資料長什麼樣子
  config.js           固定選項：商品類別、風格、色系、唇色髮色
  utils.js            小工具：提示訊息、金額格式
  storage.js          存檔（IndexedDB）
  sample-items.js     示範商品
  biz-data.js         企業端儀表板：回饋統計、示範回饋資料、ROI 試算
  person.js           取得人像與商品圖片
  fit-analysis.js     ★ AI 適配分析的規則
  learning.js         分身學習紀錄
  advisor.js          問我的分身（AI 顧問）
  import.js           匯入商品、去背
  events.js           所有點擊、輸入、上傳、拖曳的處理
  ui/
    router.js         換頁、標題列、下方分頁列
    components.js     共用元件：按鈕、滑桿、輸入框
    preview.js        預覽圖要畫什麼
  views/              每一頁的畫面（HTML）
    home.js           首頁、歡迎頁
    simulate.js       試穿、造型、配件、居家
    items.js          匯入、適配分析、比較、收藏、回饋
    twin.js           數位分身各頁
    account.js        我的、隱私、會員方案
    biz.js            企業端數據儀表板（退貨原因、合身度、ROI）
  actions/            每個按鈕按下去做什麼（和 views/ 對應）
  engine/             ★ 影像引擎
    models.js         下載並啟動 MediaPipe 與去背模型
    analyze-person.js 找出肩膀、臀部、臉、嘴唇、頭髮、衣服的位置
    try-on.js         把衣服貼到身上、配件定位
    makeup.js         換唇色、髮色
    cutout.js         商品圖去背（AI 自動、依背景色、有人穿著）
    screenshot.js     整頁商品截圖：找出商品照片區塊
    canvas-utils.js   畫布小工具
    samples.js        程式畫的示範人像與示範商品
```

### 運作方式

1. 畫面上的按鈕都有 `data-go="頁面"`（換頁）或 `data-a="動作"`（做事），由 `events.js` 統一接收
2. 動作會修改 `state.js` 裡的 `app`，接著呼叫 `renderPage()`
3. `renderPage()` 用 `views/` 產生這一頁的 HTML，再交給 `preview.js` 用影像引擎畫出預覽圖

### 企劃書功能 → 程式位置

| 企劃書功能 | 畫面 | 程式 |
|---|---|---|
| 01 首次體驗與資料授權 | 01、02 | `views/home.js`、`views/account.js` |
| 02 首頁與商品匯入 | 03、04 | `views/home.js`、`views/items.js`、`import.js`、`engine/cutout.js` |
| 03 服飾試穿 | 05、06 | `views/simulate.js`、`engine/analyze-person.js`、`engine/try-on.js` |
| 04 居家空間模擬 | 07、08 | `views/simulate.js`、`ui/preview.js` |
| 05 適配分析與比較 | 09、10 | `fit-analysis.js`、`views/items.js` |
| 06 收藏與購後回饋 | 11、12 | `views/items.js`、`actions/items.js` |
| 07、08 數位分身 | 13～16 | `views/twin.js`、`actions/twin.js` |
| 09 AI 顧問與學習紀錄 | 17、18 | `advisor.js`、`learning.js` |
| 10 會員與隱私 | 19、20 | `views/account.js`、`storage.js` |
| 11 造型與配件 | 21A、21B | `engine/makeup.js`、`engine/try-on.js` |
| 12 生成狀態與方案 | 23、24 | `ui/components.js`（處理中畫面）、`views/account.js` |
| 企業端數據儀表板（Part C：B2B 價值、退貨成本 ROI） | 企業端網址（結尾 `#biz`） | `views/biz.js`、`biz-data.js`（統計、示範資料、ROI 公式） |

---

## 四、兩個人怎麼分工

建議照資料夾切開，**盡量不要兩個人同時改同一個檔案**：

- **A：影像與模擬**：`engine/`、`views/simulate.js`、`actions/simulate.js`、`ui/preview.js`
- **B：資料與分析**：`fit-analysis.js`、`advisor.js`、`learning.js`、`views/items.js`、`views/twin.js`、`views/account.js` 和對應的 `actions/`
- 共用的 `state.js`、`config.js`、`css/style.css`：要改之前先跟對方說一聲

每次開始改之前，先拿最新版本（網頁上改就直接在 GitHub 編輯；用 VS Code 就先 **Pull**）。改完馬上 **Commit**，commit 訊息寫清楚改了什麼，例如「新增洋裝的尺寸判斷」。

## 五、用 Claude 改程式的建議

- 一次只請它改一件事，並告訴它檔案名稱，例如：「在 `js/fit-analysis.js` 的尺寸判斷加上洋裝的腰圍比較」
- 改完一定要在瀏覽器實際點過一次
- 把好用的 prompt 和改之前／改之後的畫面截圖留下來，報告「開發工具與技術架構」可以用

## 六、限制（報告時可以主動說明）

- 衣服是「貼圖」而不是真的布料模擬，看不出垂墜感或轉身的樣子
- 尺寸要使用者自己量，系統不會從照片推測身形
- 商品價格、尺寸要自己填，不會自動讀取網站資料
- 適配分析與 AI 顧問是固定規則，不是大型語言模型

## 授權

`models/` 內的 MediaPipe 檔案與 U²-Net-p 模型採用 Apache License 2.0，onnxruntime-web 採用 MIT License，詳見 `models/LICENSE.txt`。
