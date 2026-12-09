#!/usr/bin/env bash
# PR body 驗證證據閘門（CI 版；本機 hook 版是 plugin/hooks/pre-pr-gate.sh 閘門 5）
#
# 讀 PR body 的「## 驗證證據」區塊，要求：
#   1. 區塊存在
#   2. 含驗證報告連結（https://…）或一行「核心旅程不適用：<具體原因>」
#   3. 非不適用時，核心旅程摘要表至少一列「正常」+ 一列「錯誤路徑」，且沒有 ⬜／❌
#
# 為什麼要在 CI 再檢一次：本機 hook 只在 Claude 的 Bash 工具觸發，Codex／手動 gh／pipeline runner 都繞得過。
# #171 Phase A 的 PR 在 task.md verify 未勾的狀態下發出並 merge，四天後 #188「無法建立場次」。
#
# 環境變數：
#   BODY      PR body（必填）
#   HEAD_REF  head branch 名（chore/docs/ci/build/test/dependabot/renovate 前綴豁免）
#   LABELS    逗號分隔 label（含 evidence-exempt 豁免）
#   AUTHOR    PR 作者（*[bot] 豁免）
#   REPO      owner/repo（github.repository；決定 `#N` 是否指中央 issue）
#   MODE      block（缺就 exit 1）| warn（預設；只印 ::warning）
#   CHANGED_FILES  換行分隔的 PR 變更檔（選填；workflow 從 API 讀）。有介面檔時「核心旅程不適用」不能免驗證報告
#   CHANGED_FILES_ERROR  1＝workflow 讀變更檔失敗：無法判斷有沒有介面檔，「不適用」卻沒報告就當問題
#
# 另檢查 closing keyword（#364）：PR body 用 close／fix／resolve（含 -s／-d、冒號）指向中央 issue
# daodaoedu/daodao#N 或其 URL 時，PR merge 進預設分支就會自動關卡，board 內建 workflow 移 Done，
# 跳過 dev 冒煙與 PM 驗收（#333／#335／#337）。在 daodao root 本身，`#N` 也是中央 issue。
# 這項不吃上面的豁免（docs／chore PR、evidence-exempt、bot 一樣會關卡），模式同 MODE。
# 程式碼區塊（``` 與 `…`）裡的範例不算——GitHub 不解析其中的 issue 參照。
set -euo pipefail

BODY="${BODY:-}"
HEAD_REF="${HEAD_REF:-}"
LABELS="${LABELS:-}"
AUTHOR="${AUTHOR:-}"
REPO="${REPO:-}"
MODE="${MODE:-warn}"
CHANGED_FILES="${CHANGED_FILES:-}"
CHANGED_FILES_ERROR="${CHANGED_FILES_ERROR:-0}"

problems=()

central_refs='daodaoedu/daodao#[0-9]+|(\[[^]]*\]\()?https?://github\.com/daodaoedu/daodao/issues/[0-9]+'
[ "$(printf '%s' "$REPO" | tr '[:upper:]' '[:lower:]')" = "daodaoedu/daodao" ] && central_refs="$central_refs|#[0-9]+"
closing_hits=$(printf '%s\n' "$BODY" \
  | LC_ALL=C awk '/^[[:space:]]*(```|~~~)/ { fence = !fence; next } !fence' \
  | LC_ALL=C sed -E 's/`[^`]*`//g' \
  | LC_ALL=C grep -oiE "(^|[^[:alnum:]_])(close[sd]?|fix(e[sd])?|resolve[sd]?):?[[:space:]]+(${central_refs})" \
  | LC_ALL=C sed -E 's/^[^[:alpha:]]*//' | paste -sd ';' - || true)
if [ -n "$closing_hits" ]; then
  problems+=("PR body 用 closing keyword 指向中央 issue（${closing_hits}）：merge 時 GitHub 會自動關卡、board 移 Done，跳過 dev 冒煙與 PM 驗收。改寫成獨立一行 Refs daodaoedu/daodao#N（卡片由 PM 驗收後關閉）")
fi

# sub-repo 的 `Closes #N` 關的是自己 repo 的 issue。有中央卡時那只是鏡像，可以關；沒有中央卡時它就是
# 唯一的需求卡，merge 即關卡、跳過 PM 驗收（daodao-f2e #1307：雲端 session 開卡在 f2e、PR 寫 Closes #1255）。
if [ "$(printf '%s' "$REPO" | tr '[:upper:]' '[:lower:]')" != "daodaoedu/daodao" ]; then
  body_no_code=$(printf '%s\n' "$BODY" \
    | LC_ALL=C awk '/^[[:space:]]*(```|~~~)/ { fence = !fence; next } !fence' \
    | LC_ALL=C sed -E 's/`[^`]*`//g')
  local_close=$(printf '%s\n' "$body_no_code" \
    | LC_ALL=C grep -oiE "(^|[^[:alnum:]_])(close[sd]?|fix(e[sd])?|resolve[sd]?):?[[:space:]]+#[0-9]+" \
    | LC_ALL=C sed -E 's/^[^[:alpha:]]*//' | paste -sd ';' - || true)
  if [ -n "$local_close" ] && ! printf '%s\n' "$body_no_code" | grep -qE 'daodaoedu/daodao#[0-9]+|github\.com/daodaoedu/daodao/issues/[0-9]+'; then
    problems+=("PR body 用 closing keyword 關本 repo issue（${local_close}），卻沒有 Refs 中央卡：這張 issue 就是唯一的需求卡，merge 會直接關卡、跳過 dev 冒煙與 PM 驗收。改寫成 Refs #N，或補上中央卡的 Refs daodaoedu/daodao#N")
  fi
fi

exempt_reason=""
case "$HEAD_REF" in
  chore/*|docs/*|ci/*|build/*|test/*|dependabot/*|renovate/*) exempt_reason="分支前綴 ${HEAD_REF%%/*}/" ;;
esac
case ",$LABELS," in *,evidence-exempt,*) exempt_reason="label evidence-exempt" ;; esac
case "$AUTHOR" in *"[bot]") exempt_reason="bot 作者 $AUTHOR" ;; esac

# 資安任務的私人驗證報告不能把連結貼在公開 repo（develop verify-report.md 步驟 4）；
# 只有這句原文可以代替報告連結，矩陣、截圖等其他證據要求不變
PRIVATE_REPORT_MARKER='驗證報告為私人文件'

evidence_problems=${#problems[@]}
if [ -n "$exempt_reason" ]; then
  echo "pr-evidence-gate: 驗證證據豁免（${exempt_reason}）"
elif ! printf '%s\n' "$BODY" | grep -q '^## 驗證證據'; then
  problems+=("PR body 缺「## 驗證證據」區塊（驗證報告連結 + 核心旅程矩陣摘要，或「核心旅程不適用：<原因>」）")
else
  section=$(printf '%s\n' "$BODY" | awk '/^## 驗證證據/{f=1; next} f && /^## /{exit} f')
  # Canonical validator is packaged with hooks; synced sub-repos get an identical sibling copy.
  script_dir="$(cd "$(dirname "$0")" && pwd)"
  read_checker="$script_dir/check-read-access-evidence.py"
  [ -f "$read_checker" ] || read_checker="$script_dir/../../plugin/hooks/check-read-access-evidence.py"
  if [ ! -f "$read_checker" ]; then
    problems+=("讀取權限驗證器缺失，不能核對證據")
  elif read_problems=$(printf '%s\n' "$BODY" | python3 "$read_checker" --scope pr 2>&1); then
    :
  else
    problems+=("$read_problems")
  fi
  if [ -f "$read_checker" ]; then
    section=$(printf '%s\n' "$BODY" | python3 "$read_checker" --scope pr --emit-section)
  fi
  # The read-access role table is not a core-journey table.
  journey_section=$(printf '%s\n' "$section" | awk '
    /^### 讀取權限驗證[[:space:]]*$/ { read_section=1; next }
    /^#{1,3} / { read_section=0 }
    !read_section { print }')
  na_line=$(printf '%s\n' "$section" | grep -m1 -E '核心旅程不適用[：:]' || true)
  if [ -n "$na_line" ]; then
    reason=$(printf '%s' "$na_line" | sed -E 's/.*核心旅程不適用[：:][[:space:]]*//')
    if [ -z "$reason" ] || printf '%s' "$reason" | grep -qE '^<.*>$'; then
      problems+=("「核心旅程不適用」沒有具體原因")
    fi
    # 「不適用」只免核心旅程矩陣，不免驗證報告：改到介面檔就要有畫面證據（#1307 用不適用跳過整份報告）
    ui_files=$(printf '%s\n' "$CHANGED_FILES" | grep -E '\.(tsx|jsx|vue|css|scss)$' | grep -vE '(^|/)__tests__/|\.(test|spec)\.' | head -3 | paste -sd ',' - || true)
    # 連結要在寫著「報告」的那行；區塊尾端的「Generated by [Claude Code](https://claude.ai/code)」不算
    # 小改動可改貼 GitHub 上傳的截圖（拖進 PR 描述產生的 user-attachments 網址），一樣算畫面證據
    if ! printf '%s\n' "$section" | grep -E 'https?://' | grep -q '報告' \
      && ! printf '%s\n' "$section" | grep -qF "$PRIVATE_REPORT_MARKER" \
      && ! printf '%s\n' "$section" | grep -qE 'https://(github\.com/user-attachments/assets/|(private-)?user-images\.githubusercontent\.com/)'; then
      if [ -n "$ui_files" ]; then
        problems+=("改到介面檔（${ui_files}…）但「## 驗證證據」沒有驗證報告連結或截圖：「核心旅程不適用」只免旅程矩陣，不免畫面證據。小改動可直接把前後截圖拖進 PR 描述")
      elif [ "$CHANGED_FILES_ERROR" = 1 ]; then
        problems+=("讀不到 PR 變更檔，無法確認有沒有改到介面檔，而「## 驗證證據」寫不適用卻沒有驗證報告連結：補上報告連結，或重跑這個 check")
      fi
    fi
  else
    printf '%s\n' "$section" | grep -qE 'https?://' \
      || printf '%s\n' "$section" | grep -qF "$PRIVATE_REPORT_MARKER" \
      || problems+=("「## 驗證證據」沒有驗證報告連結（https://…），私人報告要寫「${PRIVATE_REPORT_MARKER}」")
    rows=$(printf '%s\n' "$journey_section" | sed -E 's/^[[:space:]]+//' | grep -E '^\|' | grep -vE '^\|[[:space:]]*(ID|-+)[[:space:]]*\|' | grep -vE '^\|[[:space:]-]*\|[[:space:]-]*\|' | LC_ALL=C grep -vE '<([^>|]*[^ -~][^>|]*|file:line)>' || true)
    if [ -z "$rows" ]; then
      problems+=("「## 驗證證據」沒有核心旅程矩陣列（| J-01 | 旅程 | 正常／錯誤路徑 | 輸入 | 預期 | 實際 |）")
    else
      printf '%s\n' "$rows" | grep -qE '⬜|❌' && problems+=("核心旅程有 ⬜／❌ 列，未驗或未過")
      unverified=$(printf '%s\n' "$rows" | grep -v '✅' || true)
      [ -z "$unverified" ] || problems+=("核心旅程有列缺 ✅（實際欄要有具體 HTTP／UI／job／SMTP 觀察值）：$(printf '%s' "$unverified" | head -1)")
      # 每條旅程（第 2 欄）都要同時有「正常」與「錯誤路徑」（第 3 欄）
      pair_problems=$(printf '%s\n' "$rows" | awk -F'|' '
        { j=$3; t=$4; gsub(/^[ \t]+|[ \t]+$/, "", j); gsub(/^[ \t]+|[ \t]+$/, "", t)
          if (j == "") next
          seen[j]=1; if (t ~ /正常/) ok[j]=1; if (t ~ /錯誤路徑/) err[j]=1 }
        END { for (j in seen) { if (!ok[j]) printf "旅程「%s」缺「正常」列；", j; if (!err[j]) printf "旅程「%s」缺「錯誤路徑」列（寫入驗拒絕輸入與保留；讀取驗拒絕存取且不含私人資料）；", j } }')
      [ -z "$pair_problems" ] || problems+=("$pair_problems")
    fi
  fi
fi

if [ "${#problems[@]}" -eq 0 ]; then
  echo "✅ pr-evidence-gate passed"
  exit 0
fi

level="warning"; [ "$MODE" = "block" ] && level="error"
for p in "${problems[@]}"; do
  echo "::${level}::pr-evidence-gate: $p"
done
if [ "${#problems[@]}" -gt "$evidence_problems" ]; then
  echo "格式見 daodaoedu/daodao plugin/skills/develop/references/journey-matrix.md；例外請加 label evidence-exempt 並在 PR 說明原因。"
fi
if [ "$MODE" = "block" ]; then
  exit 1
fi
echo "（advisory 模式：未阻擋；設定 repo variable PR_EVIDENCE_GATE_MODE=block 後升為必要檢查）"
exit 0
