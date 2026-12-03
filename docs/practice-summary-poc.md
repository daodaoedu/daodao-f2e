# 實踐結束後總結頁 POC

[實踐結束後總結頁 FRD v0.1](https://docs.google.com/document/d/1zdYuiIvbmKo-vmL0pDIey0N8sY6_hdg3-IacIFvJD7M/edit)

從 repo 根目錄執行 `pnpm install --frozen-lockfile`、`pnpm --filter @daodao/config generate:env`，再執行 `pnpm --filter @daodao/product dev`。

1. 開啟 [本人版](http://localhost:3001/zh-TW/current-summary)。切換心情分布與時間軸，查看目標、日曆、照片足跡和打卡全文。
2. 在 [實踐回顧](http://localhost:3001/zh-TW/current-summary#practice-reflection) 輸入並儲存其中一題。右上角鉛筆可重新開啟該題的編輯框。示意入口從空白開始，舊打卡文字的帶入規則見 FRD Q-001。
3. 在「選擇內容」取消勾選一張照片或一則打卡。本人版會保留完整內容。點「預覽分享頁」檢查訪客版，再用右上角「關閉預覽」返回。
4. 點「生成分享圖片」，切換直式及橫式。驗證單筆打卡、標籤雲與不加入打卡紀錄三種呈現。`en` 路徑也提供相同入口。

照片使用 Picsum 示意圖片。回顧答案及分享勾選存在目前瀏覽器分頁的工作階段，公開切換供介面示意。正式公開權限、跨裝置分享設定、API 持久化、結束通知信及登入導向請依 FRD 整合及驗收。正式實踐頁沿用原有路由。
