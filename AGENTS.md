# AI Agent Instructions

## 專案規範

進行任何開發工作（規劃、實作、除錯、review）前，先讀 `.claude/skills/project-rules/SKILL.md` 了解專案規範。

## 地圖

- 不熟 codebase 結構 → 先讀 `.claude/skills/codebase-map/SKILL.md`
- 變更可能影響其他 daodao repo（API contract、DB schema、auth）→ 先讀 `.claude/skills/system-map/SKILL.md`

## Commit 流程

commit 時必須依序執行：

1. 先執行 `.claude/skills/pre-commit-check/SKILL.md` skill 跑品質檢查（lint + typecheck）
2. 檢查通過後，執行 `.claude/skills/format-commit/SKILL.md` skill 產生 commit message
3. 使用者確認後才執行 git commit

### 品質檢查指令

- `pnpm run lint` — Biome lint 檢查
- `pnpm run typecheck` — TypeScript 類型檢查
- `pnpm run check:fix` — 自動修復 lint + format 問題

## 發 PR 前

- PR body 要有「## 驗證證據」（格式見 `.github/pull_request_template.md`），CI「PR evidence」是 dev 的必要檢查，缺了不能 merge
- 改到介面（tsx/jsx/css）就要附畫面證據：Google 文件驗證報告連結，或單一畫面小改動貼前後截圖；「核心旅程不適用」不能免這項
- 需求卡用 `Refs #<n>`；沒有中央卡 `daodaoedu/daodao#<n>` 時不要寫 `Closes`，merge 會直接關卡、跳過 PM 驗收
- 從 issue 開發優先在本機跑 daodao plugin 的 develop（Claude Desktop 選 Local）；雲端 session 缺驗證報告所需的憑證

## Push 流程

使用者說要 push 時，先詢問「要 review 嗎？」：
- Yes → 執行 `.claude/skills/code-review/SKILL.md` skill，review 完再 push
- No → 直接 push

## PR Feedback 流程

Push 並開 PR 後，使用者說「收集 feedback」或「看 PR review」時：
1. 執行 `.claude/skills/collect-pr-feedback/SKILL.md` skill
2. 收集 CI 狀態 + AI Code Review + Gemini Code Assist + 人類 reviewer 的 feedback
3. 整理成總覽表格，分類為「必須修 / 建議修 / 可忽略」
4. 詢問使用者要修正哪些
5. 修正後走正常 commit → push 流程
