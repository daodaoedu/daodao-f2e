import { z } from "zod";
import { QuestionTypeSchema } from "../schema";
import type { Answer } from "../types";

/**
 * localStorage 草稿在還原前先過 schema（daodao-f2e#788）：
 * 被竄改或舊版格式的草稿不會直接灌進 wizard／填答 state。
 *
 * 只檢查「形狀」（欄位型別、列舉值），不檢查長度或數值範圍：
 * 輸入框本身沒有 maxLength，使用者打得出來的內容都必須能原樣還原，
 * 否則一個過長的回答就會讓整份暫存被丟掉。內容規則仍由送出時的 server 驗證負責。
 */

const ToneSchema = z.enum(["formal", "casual", "friendly", "professional"]);
const OptionSchema = z.object({
  id: z.number().optional(),
  label: z.string(),
  order: z.number(),
});

const DraftQuestionSchema = z.object({
  questionText: z.string(),
  questionType: QuestionTypeSchema,
  options: z.array(OptionSchema).optional(),
  isRequired: z.boolean(),
  conditions: z.array(z.unknown()),
});

const DraftConfigSchema = z
  .object({
    isAnonymous: z.boolean(),
    isPublished: z.boolean(),
    maxResponses: z.number().nullable(),
    deadlineAt: z.string().nullable(),
    submitButtonText: z.string(),
    successMessage: z.string(),
    showProgressBar: z.boolean(),
    oneResponsePerUser: z.boolean(),
  })
  .partial();

const AIQuestionSchema = z.object({
  questionText: z.string(),
  questionType: QuestionTypeSchema,
  options: z.array(OptionSchema).optional(),
  rationale: z.string().optional(),
});

export const WizardStepSchema = z.enum(["purpose", "generate", "edit", "settings", "publish"]);

export const SurveyWizardDraftSchema = z.object({
  currentStep: WizardStepSchema,
  survey: z.object({
    title: z.string(),
    description: z.string().optional(),
    purpose: z.string().optional(),
    tone: ToneSchema,
    audience: z.string(),
    questionCount: z.number(),
    questions: z.array(DraftQuestionSchema),
    config: DraftConfigSchema,
  }),
  aiGeneratedQuestions: z.array(AIQuestionSchema).nullable(),
});

export type SurveyWizardDraft = z.infer<typeof SurveyWizardDraftSchema>;

function parseJson(raw: string | null): unknown {
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/** 解析 wizard 草稿；格式不符回傳 null，呼叫端應丟棄該草稿。 */
export function parseWizardDraft(raw: string | null): SurveyWizardDraft | null {
  const result = SurveyWizardDraftSchema.safeParse(parseJson(raw));
  return result.success ? result.data : null;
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
