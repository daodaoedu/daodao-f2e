# Google 日曆整合 POC 交接

這個分支供工程師操作、比對已確認的互動與同步規則，並非正式 Google Calendar 整合。

- FRD：[Google 日曆整合](https://docs.google.com/document/d/189dtdAaEDXX5xiGZ1m0Vc4JfZqcuOUreYEHerVWsU9A/edit)
- 分支：`feat/google-calendar-integration-poc`
- 基底：`dev`，`4eea94f9628ee97e7a7a6bf65c81a926e511973b`
- 本次僅移入 Google 日曆 POC；原來源 checkout 的其他實驗不在交接範圍。

## 啟動與核心旅程

依專案設定使用 Node.js 20.19.4、pnpm 10.20.0。安裝依賴並啟動 product：

```sh
pnpm install --frozen-lockfile
pnpm --filter @daodao/config generate:env
pnpm dev:product
```

開啟 <http://localhost:3001/dev/calendar-integration-poc>（亦支援 `/zh-TW/dev/calendar-integration-poc`）。此獨立展示入口使用示意首頁與帳號，無須登入後端。

1. 點左下頭像 → 設定 → Google 日曆整合。
2. 點「連結」；確認權限說明、服務條款與隱私權政策，勾選同意。
3. 點「Google 帳號登入」→ 選擇示意帳號 → 確認示意權限。
4. 返回整合畫面：帳號出現，標題旁顯示綠色勾勾；自動同步開啟，預設「我的日曆」。
5. 展開「展示情境」，核對來源活動與模擬 Google 活動，操作同步及錯誤情境。
6. 點「解除連結」→「取消」或「確定」。對話框沒有關閉叉號，兩顆按鈕大小一致。

正常登入後亦有設定列與 `/settings/calendar`，沿用原本的驗證機制。本分支未修改 middleware、登入 API 或共用登入狀態。兩個頁面都只在 development 模式開放，production 回傳 404；請勿直接當正式功能部署。

## FRD 決策與展示情境

- **Q001 解除連結：**停止後續同步，保留已建立的日曆活動；確認對話框說明保留行為。
- **Q002 日曆：**預設 primary；示意清單只有自己擁有且可寫入的日曆。切換日曆會搬移未來與進行中的平台活動，歷史活動留在原日曆。
- **Q003 暫停／恢復：**暫停不新增、更新或刪除活動；恢復後依最新資料補齊新增、異動、取消、刪除及退出。
- **Q004 同步資格：**只處理已加入、有明確起訖時間、尚未結束且未取消／刪除的活動，包含進行中活動；不回補過往活動。
- **Q005 欄位與錯誤：**標題含課程與聚會、起訖時間、地點、會議與活動連結。保留活動原時區，可在展示面板切換 Google 顯示時區。平台為同步欄位資料來源；模擬 Google 手動修改會在下次同步時覆寫。
- 以帳號、場次、日曆與事件對應確保重跑不重複建立。暫時失敗自動重試；持續失敗顯示重試；授權過期停止同步並要求重新連結。展示面板也可模擬授權失敗、清單失敗與唯讀日曆。
- 展示資料用 `coach.calendar@example.com`、`learner.calendar@example.com` 等示意帳號。日期相對於初始化時刻；初始歷史事件代表過往曾同步的活動，用來檢查歷史保留。
- 狀態經共用 storage helper 寫入瀏覽器 localStorage 的 `_calendarintegrationpoc`；「重設示範」可重置。畫面重新掛載會讀回儲存狀態。

## 範圍與限制

帳號清單、Google 權限對話框、日曆清單、事件與失敗情境都由瀏覽器內模型模擬，不會連線 Google、取得 OAuth token 或修改真實日曆。正式帳號選擇與授權畫面應由 Google 提供。連結使用示意目的地。

同步延遲約 800ms、暫時失敗重試約 1800ms，供展示觀察；不代表已驗證正式環境五分鐘內同步的目標。未實作後端工作佇列、權杖保護／撤銷、OAuth scopes、Google 審核、真實日曆權限檢查或多裝置一致性。「不讀取其他行程」是產品行為要求，不代表所申請的 Google scope 技術上只涵蓋平台事件。

同步規則集中於 `calendar-poc-model.ts`，有獨立模型測試；UI 與展示控制共用同一模型。這份 POC 不構成完整 QA、FRD 驗收或可合併上線的證明。

## 本次驗證

2026-12-12，以上述 dev 基底加本分支變更，在 Windows、Node.js 22.23.4、pnpm 10.20.0 驗證（與專案指定的 Node.js 20.19.4 有版本差異）：

- `pnpm run lint`：14 個任務成功；保留既有 warnings／infos。
- 對本次 13 個 TypeScript、TSX 與 locale 檔案執行 `pnpm exec biome check`：通過。
- `pnpm --filter @daodao/product exec vitest run src/components/settings/__tests__/calendar-poc-model.test.ts`：11 個測試通過。
- `pnpm --filter @daodao/shared exec vitest run src/lib/__tests__/storage.test.ts`：24 個測試通過。
- 全專案 `pnpm run typecheck --concurrency=1`：18 個任務成功。原預設並行執行因本機資源競爭中止後改為單工作者；首次完整執行發現 website 缺少 Next.js 自動產生的 `PageProps`／`LayoutProps`，執行既有 `pnpm --filter @daodao/website typegen` 後重跑通過。依賴以 `--ignore-scripts` 安裝，因此另行補上這項安裝準備；未修改官網原始碼。
- 隔離 checkout 暫用 port 3002 啟動 Next dev（原 port 3001 保持運作），入口回傳 HTTP 200。內建瀏覽器實際完成頭像 → 設定 → 整合 → 勾選同意 → 示意帳號選擇 → 示意授權 → 同步新增 2 筆；操作解除確認後，顯示未連結且模擬日曆仍保留 3 筆（包含原有歷史活動）。確認對話框無關閉叉號、兩顆按鈕等寬。初次編譯時瀏覽器曾逾時，降低型別檢查並行度後重新操作成功。

交接檢查：針對舊來源 checkout 混入其他實驗的風險，移植到獨立分支並逐檔審閱；保留新版本共用登入與 storage 契約。新增 storage enum 時既有型別測試攔下缺漏，已補對應 key 並重跑通過。建置快取產生的 assets 差異不納入 POC。完整正式 OAuth、後端同步與正式 PM 驗收仍待工程實作與驗證。
