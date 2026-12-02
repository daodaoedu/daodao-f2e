import { z } from "zod";
import type { IShowcasePractice } from "@/hooks/useShowcaseFeed";

// showcaseData 由 deep link／路由參數帶入，視為不可信輸入
const MAX_PARAM_LENGTH = 20_000;

const nullableString = z.string().max(2000).nullable().optional();
const nullableNumber = z.number().finite().nullable().optional();

const showcasePracticeSchema = z.object({
  id: z.string().min(1).max(100),
  title: z.string().max(500),
  status: z.enum(["active", "completed"]),
  privacy_status: z.enum(["public", "delayed"]),
  is_brewing: z.boolean().optional(),
  start_date: nullableString,
  end_date: nullableString,
  practice_action: nullableString,
  user: z
    .object({
      id: z.string().min(1).max(100),
      name: z.string().max(200),
      photo_url: nullableString,
    })
    .optional(),
  frequency_min_days: nullableNumber,
  frequency_max_days: nullableNumber,
  session_duration_minutes: nullableNumber,
  reactions: z
    .array(
      z.object({
        type: z.string(),
        count: z.number(),
        latestActorName: z.string().optional(),
      })
    )
    .optional(),
  comment_count: z.number().optional(),
  last_checkin_summary: nullableString,
});

/**
 * 安全解析實踐頁的 showcaseData 參數。
 * 解析失敗、格式不符或 id 與路由不一致時回傳 null，讓頁面走正常載入流程。
 */
export function parseShowcaseParam(
  raw: string | undefined,
  routeId: string | undefined
): IShowcasePractice | null {
  if (!raw || raw.length > MAX_PARAM_LENGTH) return null;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }

  const result = showcasePracticeSchema.safeParse(data);
  if (!result.success) return null;
  if (!routeId || result.data.id !== routeId) return null;

  return result.data;
}
