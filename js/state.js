/**
 * state.js — 整個 APP 共用的「狀態」
 *
 * 所有畫面、按鈕、繪圖都讀寫同一個 `app` 物件。
 * - app.data：使用者的資料，會存進瀏覽器（IndexedDB），重新整理後還在
 * - 其他欄位：只在這次開啟期間存在，關掉頁面就消失
 */

/** 第一次使用（或刪除全部資料後）的空白資料 */
export const defaultData = () => ({
  v: 1, // 資料格式版本，之後改格式時用來判斷舊資料
  // 外觀分身：使用者自己填的身形尺寸（公分）
  user: {
    h: "", // 身高
    bust: "", // 胸圍
    waist: "", // 腰圍
    hip: "", // 臀圍
    fit: "", // 喜歡的版型：偏寬鬆／合身／修身
  },
  // 偏好與消費分身
  prefs: {
    styles: [], // 喜歡的風格，例如「簡約」
    colors: [], // 喜歡的色系，例如「大地色」
    dis: [], // 不喜歡的材質感受，例如「刺癢」
    budget: {
      // 單件預算（NT$）
      wear: 1500, // 服飾
      acc: 800, // 配件
      furn: 15000, // 家具
      app: 5000, // 家電
    },
    remind: true, // 是否提醒「你已經有相似商品」
  },
  // 資料授權：使用者同意後才會記住
  consent: {
    photo: false, // 記住本人照片
    space: false, // 記住房間照片
    learn: false, // 從操作中學習偏好
  },
  // 商品清單。每件商品的欄位：
  //   id, cat（類別，見 config.js）, name, price, mat（材質）,
  //   dim（尺寸：bust 胸寬／腰寬、len 長度、w 寬、d 深、h 高）,
  //   styles, rgb（主色）, img（去背後的圖片）,
  //   status（want 待購／own 已擁有／none 都不是）, sample（是否為示範商品）, fb（購後回饋）
  items: [],
  logs: [], // 分身學習紀錄（見 learning.js）
  compares: [], // 儲存過的比較清單
  fb: 0, // 已填寫的回饋次數
  // 造型參考：唇色、髮色（LIP_COLORS／HAIR_COLORS 的索引）與濃淡
  look: {
    lip: 0,
    hair: 0,
    k: 0.8,
  },
  acc: {}, // 正在試戴的配件，例如 { ear: { id, adj: { dx, dy, s, r } } }
  person: null, // 本人照片（圖片網址字串）
  room: null, // 房間照片
  // 空間分身
  space: {
    name: "我的客廳",
    view: 360, // 照片左右大約拍到多寬（公分），用來換算家具大小
    w: 230, // 可用寬度
    d: 170, // 可用深度
  },
  on: false, // 是否已經看過首次歡迎頁
});

export const app = {
  // 入口：網址結尾是 #biz 時為企業端（品牌看的儀表板），其他都是消費者端
  mode: location.hash === "#biz" ? "biz" : "consumer",
  data: defaultData(), // 會存檔的使用者資料（見上方）
  photo: null, // 本人照片的辨識結果（身體、臉、頭髮位置），由 engine 產生
  demo: null, // 示範人像的辨識結果
  page: "home", // 目前在哪一頁（對應 views/ 裡的鍵名）
  pageArg: null, // 進入這一頁時帶的參數，通常是商品 id
  backStack: [], // 上一頁的紀錄，給「‹ 返回」用
  // 畫面上的暫時狀態（不存檔）：
  //   g 選中的服飾 id、ad 服飾位置微調 {dx,dy,s,len,r}、co 只換顏色、clip 貼合身形、
  //   adj 微調面板是否展開、gon 造型頁是否疊上衣服、full 看整體（false 時放大臉部）、
  //   ak 配件類別、f 選中的家具 id、fa 家具位置 {x,y,s}、mv 家具是否被拖曳過、
  //   im 匯入中的商品、cmp 比較清單、w 比較權重 {p 價格, s 風格, c 色彩}、
  //   st 收藏分頁、q 搜尋文字、fb 回饋表單、ai 顧問選的商品、chat 顧問對話、sure 刪除確認
  ui: {},
  cache: {}, // 不會變的圖片快取（例如示範客廳）
  result: null, // 預覽區目前顯示的效果圖
  original: null, // 預覽區的原圖（按「看原圖」時顯示）
  showOriginal: false, // 目前是否在看原圖
  drawSeq: 0, // 繪圖序號：連續觸發繪圖時，只顯示最後一次的結果
};

/** 用 id 找商品 */
export const findItem = (id) => app.data.items.find((i) => i.id === id);
