import { z } from "zod";
import { QuestionTypeSchema } from "../schema";
import type { Answer } from "../types";

/**
 * localStorage 草稿在還原前先過 schema（daodao-f2e#788）：
 * 被竄改或舊版格式的草稿不會直接灌進 wizard／填答 state。
 * 草稿允許未完成的內容（例如標題還空著），但型別與長度必須合理。
 */

const MAX_TEXT = 5000;
const MAX_QUESTIONS = 100;
const MAX_OPTIONS = 100;

const ToneSchema = z.enum(["formal", "casual", "friendly", "professional"]);
const OptionSchema = z.object({
  id: z.number().optional(),
  label: z.string().max(MAX_TEXT),
  order: z.number(),
});

const DraftQuestionSchema = z.object({
  questionText: z.string().max(MAX_TEXT),
  questionType: QuestionTypeSchema,
  options: z.array(OptionSchema).max(MAX_OPTIONS).optional(),
  isRequired: z.boolean(),
  conditions: z.array(z.unknown()).max(MAX_QUESTIONS),
});

const DraftConfigSchema = z
  .object({
    isAnonymous: z.boolean(),
    isPublished: z.boolean(),
    maxResponses: z.number().int().nonnegative().nullable(),
    deadlineAt: z.string().max(100).nullable(),
    submitButtonText: z.string().max(200),
    successMessage: z.string().max(MAX_TEXT),
    showProgressBar: z.boolean(),
    oneResponsePerUser: z.boolean(),
  })
  .partial();

const AIQuestionSchema = z.object({
  questionText: z.string().max(MAX_TEXT),
  questionType: QuestionTypeSchema,
  options: z.array(OptionSchema).max(MAX_OPTIONS).optional(),
  rationale: z.string().max(MAX_TEXT).optional(),
});

export const WizardStepSchema = z.enum(["purpose", "generate", "edit", "settings", "publish"]);

export const SurveyWizardDraftSchema = z.object({
  currentStep: WizardStepSchema,
  survey: z.object({
    title: z.string().max(200),
    description: z.string().max(1000).optional(),
    purpose: z.string().max(500).optional(),
    tone: ToneSchema,
    audience: z.string().max(100),
    questionCount: z.number().int().min(3).max(20),
    questions: z.array(DraftQuestionSchema).max(MAX_QUESTIONS),
    config: DraftConfigSchema,
  }),
  aiGeneratedQuestions: z.array(AIQuestionSchema).max(MAX_QUESTIONS).nullable(),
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
  z.string().max(MAX_TEXT),
  z.array(z.string().max(MAX_TEXT)).max(MAX_OPTIONS),
  z.array(z.number()).max(MAX_OPTIONS),
  z.number(),
  z.boolean(),
  z.null(),
]);

const AnswerSchema = z.object({
  questionId: z.string().max(100),
  value: AnswerValueSchema,
  answeredAt: z.string().max(100).optional(),
});

const SavedAnswersSchema = z
  .record(z.string().max(100), AnswerSchema)
  .refine((answers) => Object.keys(answers).length <= MAX_QUESTIONS)
  .refine((answers) => Object.entries(answers).every(([key, answer]) => key === answer.questionId));

/** 解析填答頁暫存的答案；格式不符回傳 null。 */
export function parseSavedAnswers(raw: string | null): Record<string, Answer> | null {
  const result = SavedAnswersSchema.safeParse(parseJson(raw));
  return result.success ? result.data : null;
}
