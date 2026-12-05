import type { PracticeCheckIn } from "@daodao/api";
import { PracticeSummaryPocPage } from "./practice-summary-page";
import type { PracticeSummaryPocData } from "./types";

const demoSummary: PracticeSummaryPocData = {
  userName: "示意資料｜小島",
  userPhotoURL: null,
  practiceId: "current-summary-poc",
  practiceName: "示意｜每天閱讀 20 分鐘",
  cohortName: "秋季共學班",
  organizationName: "島島教育",
  practiceDescription: "透過每天一點點閱讀，慢慢累積自己的知識地圖。",
  startDate: "2026-10-01",
  endDate: "2026-10-30",
  checkInCount: 24,
  topMoods: [
    { mood: "happy", count: 16, lastOccurredAt: "2026-10-30T09:00:00.000Z" },
    { mood: "good", count: 5, lastOccurredAt: "2026-10-29T09:00:00.000Z" },
    { mood: "neutral", count: 3, lastOccurredAt: "2026-10-28T09:00:00.000Z" },
  ],
  topNotes: [
    "今天讀到一段很喜歡的文字，讓我重新想起開始閱讀的原因。",
    "從一開始很難靜下心，到現在會期待每天的閱讀時間。",
    "累積起來的每一頁，都比想像中更有力量。",
  ],
  encouragementText: "每一次翻開書頁，都是你為自己留下的成長足跡。",
};

/** 示意打卡時間軸：跳過的天數（示意「偶爾會錯過一天」），固定值以確保畫面可重現 */
const SKIP_DAYS = new Set([5, 12, 15, 19, 23, 26]);
/** 示意打卡時間軸：留下照片的天數 */
const PHOTO_DAYS = new Set([3, 8, 13, 18, 24, 29]);
/** 示意打卡標籤：突破 3、改進 5、進步 4、困惑 2 */
const DEMO_TAG_SEQUENCE = [
  "改進",
  "進步",
  "突破",
  "困惑",
  "改進",
  "進步",
  "突破",
  "困惑",
  "改進",
  "進步",
  "突破",
  "改進",
  "進步",
  "改進",
];
const SAMPLE_NOTES = [
  "今天讀到一段很喜歡的文字，讓我重新想起開始閱讀的原因。",
  "從一開始很難靜下心，到現在會期待每天的閱讀時間。",
  "累積起來的每一頁，都比想像中更有力量。",
  "睡前翻了幾頁，比滑手機更容易放鬆下來。",
  "今天有點累，但還是把進度補上了，小小的堅持。",
  "這本書比想像中有趣，差點忘記時間。",
];
const LONG_DEMO_NOTE =
  "今天重新翻開這本書時，我原本只打算讀幾頁，沒想到慢慢讀著讀著，就把最近一直放在心上的事情也想清楚了一些。以前我總覺得閱讀要有完整的時間、安靜的環境，還要能記住很多內容，才算真正開始；現在才發現，即使是在忙碌的一天裡停下來十分鐘，也能讓心情慢慢沉澱。讀到主角面對挫折仍然願意嘗試的段落，我想起自己最近遇到的困難，也重新看見那些已經完成的小事。或許改變不會一次出現，但每次願意多讀一頁、多想一點、多給自己一點耐心，都是往前走的證明。接下來我想繼續保持這個習慣，不要求每天都讀很多，只希望能在生活中留下一小段時間，陪自己探索新的想法，也記得欣賞一路累積的每一個小小進步。";

const demoCheckIns: PracticeCheckIn[] = Array.from({ length: 30 }, (_, i) => i + 1)
  .filter((day) => !SKIP_DAYS.has(day))
  .map((day, index) => {
    const checkinDate = `2026-10-${String(day).padStart(2, "0")}`;
    return {
      id: day,
      practiceId: 0,
      userId: 0,
      checkinDate,
      mood: index % 3 === 2 ? "neutral" : index % 2 === 0 ? "good" : "happy",
      note:
        day === 1
          ? LONG_DEMO_NOTE
          : day === 30
            ? "完成這個月的閱讀實踐，發現每天留一點時間給自己很重要。\n\n下次可以做什麼調整或嘗試？\n我想接著挑戰每天閱讀 30 分鐘，並把喜歡的句子整理成筆記。"
            : SAMPLE_NOTES[index % SAMPLE_NOTES.length],
      imageUrls: PHOTO_DAYS.has(day)
        ? [`https://picsum.photos/seed/dao-practice-${day}/480/480`]
        : [],
      ogImageUrl: null,
      tags: DEMO_TAG_SEQUENCE[index] ? [DEMO_TAG_SEQUENCE[index]] : [],
      viewCount: 0,
      createdAt: `${checkinDate}T09:00:00.000Z`,
    };
  });

export function CurrentSummaryDemoPage({
  isPreview = false,
  isCelebrationDemo = false,
}: {
  isPreview?: boolean;
  isCelebrationDemo?: boolean;
}) {
  return (
    <PracticeSummaryPocPage
      summary={demoSummary}
      checkIns={demoCheckIns}
      isPreview={isPreview}
      isCelebrationDemo={isCelebrationDemo}
    />
  );
}
