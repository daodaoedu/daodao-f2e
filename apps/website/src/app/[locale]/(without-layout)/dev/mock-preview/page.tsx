"use client";

// ============================================================================
// Dev Preview — feat/checkout 打卡功能假資料
// ============================================================================

const mockUser = {
  id: "mock-user-001",
  name: "陳曉雯",
  photoURL: "https://api.dicebear.com/7.x/avataaars/svg?seed=daodao-mock-user",
  selfIntroduction: "喜歡探索新事物、慢慢累積自己的習慣。",
  tagList: ["自我成長", "閱讀", "程式學習"],
  customId: "xiaowen_chen",
};

const mockPractice = {
  id: "mock-practice-abc123",
  title: "每天寫 30 分鐘學習筆記",
  practiceAction: "用自己的話整理當天學到的一個概念，記錄在筆記本或 Notion 裡",
  startDate: "2026-03-01",
  endDate: "2026-03-21",
  durationDays: 21,
  frequencyMinDays: 4,
  frequencyMaxDays: 7,
  sessionDurationMinutes: 30,
  status: "active",
  progressPercentage: 62,
  checkInCount: 13,
  themeColor: "#C3EEFF",
  tags: ["學習", "筆記", "自我成長"],
  stats: { commentCount: 3, viewCount: 42 },
};

const MOOD_LABEL: Record<string, string> = {
  give_up: "😔 想放棄",
  frustrated: "😤 受挫",
  bored: "😑 無聊",
  neutral: "😐 普通",
  good: "🙂 還不錯",
  happy: "😄 開心",
};

const mockCheckInRecords = [
  {
    id: 1001,
    checkinDate: "2026-03-18",
    mood: "good",
    note: "今天整理了 TypeScript 泛型的概念，寫下來才發現自己其實理解得不夠深，明天繼續補充。",
    imageUrls: [] as string[],
    tags: ["TypeScript", "有收穫"],
  },
  {
    id: 1002,
    checkinDate: "2026-03-17",
    mood: "happy",
    note: "複習了 React useCallback 和 useMemo 的差異，豁然開朗！之前一直搞混，現在終於清楚了。",
    imageUrls: ["https://placehold.co/300x200/C3EEFF/333?text=筆記截圖"],
    tags: ["React", "豁然開朗"],
  },
  {
    id: 1003,
    checkinDate: "2026-03-15",
    mood: "neutral",
    note: "今天有點累，只寫了一點點。不過還是有打開筆記本，算是有完成。",
    imageUrls: [] as string[],
    tags: ["堅持"],
  },
  {
    id: 1004,
    checkinDate: "2026-03-14",
    mood: "happy",
    note: "整理了 async/await 的錯誤處理模式，搭配 try-catch 和 Promise.allSettled，感覺很實用。",
    imageUrls: [] as string[],
    tags: ["JavaScript", "有收穫", "實用"],
  },
  {
    id: 1005,
    checkinDate: "2026-03-12",
    mood: "bored",
    note: "今天讀的東西比較枯燥，但還是寫完了。",
    imageUrls: [] as string[],
    tags: [],
  },
];

export default function MockPreviewPage() {
  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 font-sans">
      <div className="max-w-lg mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-xl p-3 text-sm text-gray-400 text-center border border-dashed border-gray-300">
          🛠 Dev Preview — <strong>feat/checkout</strong> 打卡功能假資料
        </div>

        {/* 假使用者 */}
        <section>
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
            假使用者
          </h2>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
              <img
                src={mockUser.photoURL}
                alt={mockUser.name}
                className="w-14 h-14 rounded-full bg-gray-200 border border-gray-100"
              />
              <div className="flex-1">
                <div className="font-semibold text-gray-800 text-base">{mockUser.name}</div>
                <div className="text-xs text-gray-400">@{mockUser.customId}</div>
                <div className="text-sm text-gray-500 mt-0.5">{mockUser.selfIntroduction}</div>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap mt-3">
              {mockUser.tagList.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-blue-50 text-blue-500 border border-blue-100 px-2 py-0.5 rounded-full"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* 假實踐 */}
        <section>
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
            假實踐
          </h2>
          <div className="bg-white rounded-xl p-4 shadow-sm space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex-1">
                <div className="font-semibold text-gray-800 text-base leading-snug">
                  {mockPractice.title}
                </div>
                <div className="text-sm text-gray-500 mt-1">{mockPractice.practiceAction}</div>
              </div>
              <div
                className="shrink-0 w-5 h-5 rounded-full mt-1 border border-gray-200"
                style={{ backgroundColor: mockPractice.themeColor }}
                title={`主題色 ${mockPractice.themeColor}`}
              />
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-gray-500">
              <span>
                📅 {mockPractice.startDate} ～ {mockPractice.endDate}
              </span>
              <span>📆 {mockPractice.durationDays} 天</span>
              <span>⏱ {mockPractice.sessionDurationMinutes} 分鐘/次</span>
              <span>
                🔁 {mockPractice.frequencyMinDays}～{mockPractice.frequencyMaxDays} 天/週
              </span>
            </div>

            {/* 進度條 */}
            <div>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>進度</span>
                <span>
                  {mockPractice.progressPercentage}%（已打卡 {mockPractice.checkInCount} 次）
                </span>
              </div>
              <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${mockPractice.progressPercentage}%`,
                    backgroundColor: mockPractice.themeColor,
                  }}
                />
              </div>
            </div>

            <div className="flex gap-2 flex-wrap">
              {mockPractice.tags.map((tag) => (
                <span
                  key={tag}
                  className="text-xs bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <div className="text-xs text-gray-400 pt-1 border-t border-gray-50">
              狀態：<span className="text-green-500 font-medium">{mockPractice.status}</span>
              　留言 {mockPractice.stats.commentCount} ／ 瀏覽 {mockPractice.stats.viewCount}
            </div>
          </div>
        </section>

        {/* 打卡記錄 */}
        <section>
          <h2 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">
            打卡記錄（{mockCheckInRecords.length} 筆）
          </h2>
          <div className="space-y-3">
            {mockCheckInRecords.map((checkIn) => (
              <div key={checkIn.id} className="bg-white rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-medium text-gray-400">{checkIn.checkinDate}</div>
                  <div className="text-sm">{MOOD_LABEL[checkIn.mood] ?? checkIn.mood}</div>
                </div>
                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                  {checkIn.note}
                </p>
                {checkIn.imageUrls.length > 0 && (
                  <img
                    src={checkIn.imageUrls[0]}
                    alt="打卡圖片"
                    className="mt-3 rounded-lg w-full object-cover max-h-40"
                  />
                )}
                {checkIn.tags.length > 0 && (
                  <div className="flex gap-2 flex-wrap mt-2">
                    {checkIn.tags.map((tag) => (
                      <span key={tag} className="text-xs text-[#00AECB] font-medium">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        <div className="text-center text-xs text-gray-300 pb-4">
          ID: {mockUser.id} ／ {mockPractice.id}
        </div>
      </div>
    </div>
  );
}
