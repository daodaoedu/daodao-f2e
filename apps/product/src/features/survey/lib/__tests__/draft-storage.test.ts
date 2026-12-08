import { describe, expect, it } from "vitest";
import { parseSavedAnswers, parseWizardDraft } from "../draft-storage";

const validDraft = {
  currentStep: "edit",
  survey: {
    title: "",
    description: "",
    purpose: "了解學習習慣",
    tone: "friendly",
    audience: "一般受眾",
    questionCount: 10,
    questions: [
      {
        questionText: "你多久學一次？",
        questionType: "single_choice",
        options: [{ label: "每天", order: 0 }],
        isRequired: true,
        conditions: [],
      },
    ],
    config: { isAnonymous: false, showProgressBar: true },
  },
  aiGeneratedQuestions: null,
  isGenerating: true,
  draftKey: "survey-draft-1",
};

describe("survey wizard draft restore (daodao-f2e#788)", () => {
  it("restores an unfinished but well-formed draft, including an empty title", () => {
    const draft = parseWizardDraft(JSON.stringify(validDraft));
    expect(draft?.currentStep).toBe("edit");
    expect(draft?.survey.questions[0]?.questionText).toBe("你多久學一次？");
  });

  it("rejects drafts whose shape would corrupt wizard state", () => {
    const tampered = (patch: Record<string, unknown>) =>
      parseWizardDraft(JSON.stringify({ ...validDraft, ...patch }));
    expect(tampered({ currentStep: "admin" })).toBeNull();
    expect(tampered({ survey: { ...validDraft.survey, questions: "<img onerror>" } })).toBeNull();
    expect(
      tampered({
        survey: {
          ...validDraft.survey,
          questions: [{ ...validDraft.survey.questions[0], questionType: "script" }],
        },
      })
    ).toBeNull();
    expect(tampered({ survey: { ...validDraft.survey, questionCount: "10" } })).toBeNull();
  });

  it("keeps drafts with values the inputs can produce, even if publishing would reject them", () => {
    const longTitle = "長".repeat(500);
    const draft = parseWizardDraft(
      JSON.stringify({
        ...validDraft,
        survey: {
          ...validDraft.survey,
          title: longTitle,
          questionCount: 0,
          config: { maxResponses: -1 },
        },
      })
    );
    expect(draft?.survey.title).toBe(longTitle);
    expect(draft?.survey.questionCount).toBe(0);
  });

  it("returns null for malformed JSON or an empty slot instead of throwing", () => {
    expect(parseWizardDraft("{not json")).toBeNull();
    expect(parseWizardDraft(null)).toBeNull();
    expect(parseWizardDraft("null")).toBeNull();
  });
});

describe("survey response answers restore (daodao-f2e#788)", () => {
  it("restores saved answers keyed by their question id", () => {
    const saved = {
      q1: { questionId: "q1", value: "每天", answeredAt: "2026-12-08T00:00:00.000Z" },
      q2: { questionId: "q2", value: [1, 2] },
      q3: { questionId: "q3", value: false },
    };
    expect(parseSavedAnswers(JSON.stringify(saved))).toEqual(saved);
  });

  it("restores a long free-text answer instead of discarding every saved answer", () => {
    const saved = { q1: { questionId: "q1", value: "字".repeat(20_000) } };
    expect(parseSavedAnswers(JSON.stringify(saved))).toEqual(saved);
  });

  it("rejects answers with foreign shapes or mismatched keys", () => {
    expect(
      parseSavedAnswers(JSON.stringify({ q1: { questionId: "q1", value: { $gt: 1 } } }))
    ).toBeNull();
    expect(parseSavedAnswers(JSON.stringify({ q1: { questionId: "q9", value: "x" } }))).toBeNull();
    expect(parseSavedAnswers(JSON.stringify(["q1"]))).toBeNull();
    expect(parseSavedAnswers("{oops")).toBeNull();
  });
});
