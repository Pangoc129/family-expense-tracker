# 屋企記賬 · 雙人記賬本 (PWA)

專為兩公婆設計嘅手機網頁記賬 App（支援 iPhone / Android「加入主畫面」當 App 用），只記錄支出、分辨邊個俾錢、支援 Google Drive / Google Sheet 雙人同步，同埋提供每月消費 Review。

## 主要功能

- **一隻手極速記賬**：自訂計算機鍵盤（支援 `+` 連加計數）、預設「老公 / 老婆」俾錢人、港幣 (HKD) 計價、常用備註標籤。
- **每日支出明細**：按日期分組，可按「邊個俾錢」、分類或關鍵字即時搜尋。
- **每月消費 Review**：
  - 本月總支出 & 同上月比較增減（HK$ 同百分比）
  - 兩人各自支出總額與比例對比
  - 互動式分類圓餅圖（點擊可查看各分類金額、佔比同上月對比）
  - 近 6 個月支出趨勢柱狀圖（可切換月份）
  - 最大單筆消費、日均使費、一鍵匯出每月 / 全部 CSV（帶 UTF-8 BOM，Excel 繁中唔會亂碼）
- **Google Drive / Google Sheet 雙人同步**：
  - 透過內附 [`google-apps-script/Code.gs`](google-apps-script/Code.gs) 連接你哋自己嘅 Google Sheet，唔使租用第三方伺服器。
  - 支援離線暫存隊列，返到有網自動補同步。

## 本機開發同預覽

```bash
npm install
npm run dev
```

建置正式版（可部署到 Vercel / Netlify / Cloudflare Pages / GitHub Pages）：

```bash
npm run build
```

執行單元測試：

```bash
npm test
```

## 連接 Google Sheet 同步步驟

1. 喺 Google Drive 開一個新 Google Sheet。
2. 選單撳 **擴充功能 → Apps Script**，貼上 [`google-apps-script/Code.gs`](google-apps-script/Code.gs)（或喺 App 入面「設定」頁一鍵複製）。
3. 如有需要，可喺第 1 行設定 `ACCESS_PIN`。
4. 右上角 **部署 → 新增部署 → 網頁應用程式**：
   - 執行身分：**我**
   - 誰可以存取：**任何人**
5. 複製部署後嘅 Web App URL，你同老婆各自喺手機 App「設定」貼上同一條 URL 同 PIN 碼即可即時同步！
