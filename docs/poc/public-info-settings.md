# 公開資訊設定 POC

## 從哪裡看

登入 Web 產品站，開啟 `/zh-TW/settings/public-info`。修改欄位後按「儲存」，再以另一個帳號開啟 `/zh-TW/users/<使用者 ID>`。

- 在名稱和使用者 ID 之間填寫選填的「專業稱謂」。提示文字為 `例如「職涯諮詢師」`，儲存後在公開檔案名稱下方顯示，也可清空。
- 「其他社群」提供 X 網址欄位。Facebook、Discord、LINE 從表單和公開檔案移除，既有值保留在資料庫。
- 單獨變更「隱藏連結數」可直接儲存。開啟後公開檔案會移除連結數的圖示、數字和標籤，關閉後顯示原來的連結數。

## 串接條件

- `daodao-storage` 需新增可空的 `contacts.x`（`VARCHAR(2048)`）及 `users.professional_title`（`VARCHAR(80)`）。Migration 應依當前分支編號安排。
- `daodao-server` 需在 `PUT /api/v1/users/me` 的 multipart 表單處理 `contactList.x`、`professionalTitle` 和 `hideConnectionsCount`。X 網址及稱謂應接受空字串以清除資料，省略欄位應保留目前設定。
- `GET /api/v1/users/me` 需回傳三個值供表單重載。`GET /api/v1/users/profile/{identifier}` 需回傳 X、稱謂與隱藏狀態，隱藏時回傳 `connectionsCount: null`。前端型別只同步本 POC 的欄位，正式整合時再從後端產生及同步完整 OpenAPI 型別。

## 本機原型驗證

在隔離資料庫和合成測試帳號上，已查核 X 與稱謂的儲存、重新載入、公開顯示及清空。從設定頁切換連結數並重新載入後，已用另一個測試帳號確認公開檔案的顯示與隱藏兩種狀態。

以上是移植前的本機驗證。若搭配尚未更新的 API，分支可供檢視介面與程式碼，完整儲存流程須搭配上述後端變更。

## 移植後檢查

- 以最新 `dev` 的前端工作樹執行 `pnpm run lint`、`pnpm run typecheck` 及既有安全網址測試，41 個測試通過。
- 英文預覽 `/en/settings/public-info` 已確認稱謂、X 與隱藏連結數開關，移除的三個社群欄位也未出現。中文預覽在此環境遇到語系重新導向迴圈，完整儲存流程的實測以原本的隔離原型為準。
