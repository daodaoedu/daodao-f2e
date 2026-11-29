# Task: #1258 梯次頁標題寬度太窄，且實踐卡片只有箭頭可點跳頁

**一句話重述**：在學員端梯次頁（cohort-member-page），放寬頂部梯次標題寬度、並讓整張實踐卡片都可點擊進入實踐。

- **Issue**：https://github.com/daodaoedu/daodao-f2e/issues/1258
- **Repo**：daodao-f2e
- **Branch**：fix/cohort-title-card-click
- **Worktree**：.claude/worktrees/1258-cohort-title-card-click/daodao-f2e
- **Status**：implementing

## 涉及檔案

- `apps/product/src/components/cohort/cohort-member-page.tsx`（標題寬度）
- `apps/product/src/components/dashboard/in-progress-task-card.tsx`（卡片點擊範圍）

## 設計草圖

不適用：純樣式修正，無 API 或資料形狀變動。

## 驗收契約

- [ ] AC-01：梯次名稱較長時，標題可使用足夠寬度，不被右側日曆與設定圖示壓縮
  - 驗證方式：手機 viewport，檢查標題列 flex 佈局，左側 div 有 flex-1 min-w-0
  - 證據：尚未執行
- [ ] AC-02：點實踐卡片任何位置（含空白處），進入該實踐頁
  - 驗證方式：檢查打卡按鈕的 stopPropagation 範圍縮小到按鈕本身，不佔整列
  - 證據：尚未執行
- [ ] AC-03：點「打卡」按鈕只開啟打卡表單，不跳頁
  - 驗證方式：打卡 span 仍保留 stopPropagation，但範圍縮小為 w-fit ml-auto
  - 證據：尚未執行

## 接手點

實作完成，尚未 commit。需要 verify。
