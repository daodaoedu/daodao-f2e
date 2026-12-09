import { z } from "zod";
import type { Answer } from "../types";

/**
 * 填答頁暫存答案在還原前先過 schema（daodao-f2e#788）：
 * 被竄改或舊版格式的暫存不會直接灌進填答 state。
 *
 * 只檢查「形狀」（欄位型別），不檢查長度：輸入框本身沒有 maxLength，
 * 使用者打得出來的內容都必須能原樣還原，否則一個過長的回答就會讓整份暫存被丟掉。
 * 內容規則仍由送出時的 server 驗證負責。
 */

function parseJson(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const AnswerValueSchema = z.union([
  z.string(),
  z.array(z.string()),
  z.array(z.number()),
  z.number(),
  z.boolean(),
  z.null(),
]);

const AnswerSchema = z.object({
  questionId: z.string(),
  value: AnswerValueSchema,
  answeredAt: z.string().optional(),
});

const SavedAnswersSchema = z
  .record(z.string(), AnswerSchema)
  .refine((answers) => Object.entries(answers).every(([key, answer]) => key === answer.questionId));

/** 解析填答頁暫存的答案；格式不符回傳 null。 */
export function parseSavedAnswers(raw: string | null): Record<string, Answer> | null {
  const result = SavedAnswersSchema.safeParse(parseJson(raw));
  return result.success ? result.data : null;
}
