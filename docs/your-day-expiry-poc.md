# 首頁「你的今天」期限 POC

登入後開啟 `/zh-TW` 或 `/en`，在首頁查看「你的今天」。使用含有效、結束日為今天、已過期場次及實踐的測試帳號。

- 場次捷徑與場次實踐依參與場次 API 提供的當地起訖日顯示，包含首尾日。場次資料缺漏時，使用實踐回應中的場次日期，再以實踐自身日期補足。
- 個人實踐與共同挑戰依實踐自身日期顯示。已過期時整列與打卡按鈕一起消失。
- 已開啟的首頁每分鐘、以及視窗重新取得焦點時重新檢查日期。沿用 `dev` 選擇同場次打卡目標的順序。

用合成資料重跑期限案例：

```sh
pnpm --filter @daodao/product test src/components/dashboard/__tests__/your-today.test.tsx src/utils/__tests__/cohort-meeting-calendar.test.ts src/utils/__tests__/your-day-practices.test.ts src/utils/__tests__/practice-card.test.ts
```

此 POC 驗證首頁顯示條件，打卡寫入與後端權限屬於 [#569 的完整驗收](https://github.com/daodaoedu/daodao/issues/569)。
