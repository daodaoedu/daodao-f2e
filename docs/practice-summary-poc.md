# 實踐結束後總結頁

[實踐結束後總結頁 FRD v0.1](https://docs.google.com/document/d/1zdYuiIvbmKo-vmL0pDIey0N8sY6_hdg3-IacIFvJD7M/edit)（daodao#598）

POC 的示意路由（`/current-summary`、`/current-summary-preview`）已移除，畫面改接正式資料，路由為 `/practices/<實踐 ID>/summary`。

## 本機檢視

1. daodao-storage 套用 `migrate/sql/110_add_practice_summary_sharing.sql` 與 `111_update_practice_final_email_reflection_cta.sql`。
2. 啟動含總結 API 的 daodao-server（`GET /api/v1/practices/{id}/summary` 等）。
3. 從 repo 根目錄執行 `pnpm install --frozen-lockfile`、`pnpm --filter @daodao/config generate:env`，再執行 `pnpm --filter @daodao/product dev`。
4. 以實踐擁有者登入，開啟一筆已結束實踐的 `/zh-TW/practices/<實踐 ID>/summary`。

## 角色與網址

| 情境 | 結果 |
|---|---|
| 擁有者、實踐已結束 | 本人版：統計、目標、日曆、照片、打卡、兩題私人回顧、選擇內容、公開／複製連結、分享圖 |
| 擁有者加 `?preview=1` | 訪客預覽，右上角「關閉預覽」回本人版 |
| 擁有者加 `?writeReflection=1#practice-reflection` | 載入後捲到「實踐回顧」（PE07／PE08 信件連結） |
| 擁有者、實踐未結束 | 回實踐詳情 |
| 他人或未登入、總結已公開 | 訪客版（伺服器已排除隱藏內容與私人回顧） |
| 未登入、總結未公開 | 導去登入，登入後回到實踐回顧區 |
| 已登入的他人、總結未公開 | 回實踐詳情 |

慶祝動畫只在擁有者第一次開啟時播放一次，紀錄存在伺服器（跨瀏覽器與裝置）；預覽與訪客頁不會用掉這一次。
