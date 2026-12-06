import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ICheckInFormData } from "../../../types";
import { useCheckInSubmit } from "../use-check-in-submit";

const state = vi.hoisted(() => ({
  create: vi.fn(),
  update: vi.fn(),
  toastError: vi.fn(),
  confirm: undefined as ((mood: string) => Promise<boolean>) | undefined,
  close: undefined as (() => void) | undefined,
}));
vi.mock("@daodao/api", () => ({
  useCreatePracticeCheckIn: () => ({ createCheckIn: state.create }),
  useUpdatePracticeCheckIn: () => ({ updateCheckIn: state.update }),
}));
vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/ui/components/sonner", () => ({
  toast: { loading: vi.fn(), dismiss: vi.fn(), error: state.toastError },
}));
vi.mock("@/lib/server-error/use-server-error-message", () => ({
  useServerErrorMessage: () => ({ errorMessage: () => "failed" }),
}));
vi.mock("@/hooks/use-check-in-success-dialog", () => ({
  useCheckInSuccessDialog: () => ({
    openSuccessDialog: (
      _from: number,
      _to: number,
      _enc: string,
      onConfirm: (mood: string) => Promise<boolean>
    ) =>
      new Promise((resolve) => {
        state.confirm = async (mood) => {
          const saved = await onConfirm(mood);
          if (saved) resolve({ value: "complete", index: 0 });
          return saved;
        };
        state.close = () => resolve({ value: "close", index: -1 });
      }),
  }),
}));

const form: ICheckInFormData = { mood: "neutral", tags: [], description: "完成練習", media: [] };
const moodlessForm: ICheckInFormData = { ...form, mood: null };
function setup(data: ICheckInFormData = form) {
  const onComplete = vi.fn();
  let submit: ReturnType<typeof useCheckInSubmit>["submitCheckIn"];
  function Probe() {
    submit = useCheckInSubmit({ practiceId: "practice-id", onComplete }).submitCheckIn;
    return null;
  }
  renderToStaticMarkup(<Probe />);
  return { submit: () => submit(data), onComplete };
}
beforeEach(() => {
  vi.clearAllMocks();
  state.create.mockResolvedValue({ data: { id: 42 } });
  state.update.mockResolvedValue({ data: {} });
  state.confirm = undefined;
  state.close = undefined;
});

async function start(data: ICheckInFormData = form) {
  const test = setup(data);
  const pending = test.submit();
  await vi.waitFor(() => expect(state.confirm).toBeTypeOf("function"));
  return { ...test, pending };
}

describe("post-create confirmed mood persistence", () => {
  it("waits for confirmation before saving or completing", async () => {
    const { pending, onComplete } = await start();
    expect(state.create).toHaveBeenCalledTimes(1);
    expect(state.update).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
    expect(await state.confirm?.("happy")).toBe(true);
    await pending;
    expect(state.update).toHaveBeenCalledExactlyOnceWith({ mood: "happy" }, "42");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ ...form, mood: "happy" });
  });

  it("keeps the saved initial mood when the dialog is closed", async () => {
    const { pending, onComplete } = await start();
    state.close?.();
    await pending;
    expect(state.update).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(form);
  });

  it("does not update an already persisted unchanged mood", async () => {
    const { pending, onComplete } = await start();
    expect(await state.confirm?.("neutral")).toBe(true);
    await pending;
    expect(state.update).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(form);
  });

  it.each([
    "HTTP 400",
    "HTTP 503",
    "network disconnected",
  ])("keeps completion pending after %s and retries the same check-in", async (message) => {
    state.update.mockRejectedValueOnce(new Error(message));
    const { pending, onComplete } = await start(moodlessForm);
    expect(await state.confirm?.("happy")).toBe(false);
    expect(state.toastError).toHaveBeenCalledExactlyOnceWith("mood_update_failed");
    expect(onComplete).not.toHaveBeenCalled();
    expect(state.create).toHaveBeenCalledTimes(1);
    expect(await state.confirm?.("happy")).toBe(true);
    await pending;
    expect(state.create).toHaveBeenCalledTimes(1);
    expect(state.update.mock.calls).toEqual([
      [{ mood: "happy" }, "42"],
      [{ mood: "happy" }, "42"],
    ]);
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ ...moodlessForm, mood: "happy" });
  });

  it("preserves the created empty mood when the user cancels after a failed save", async () => {
    state.update.mockRejectedValueOnce(new Error("write rejected"));
    const { pending, onComplete } = await start(moodlessForm);
    expect(await state.confirm?.("happy")).toBe(false);
    expect(onComplete).not.toHaveBeenCalled();
    state.close?.();
    await pending;
    expect(state.create).toHaveBeenCalledTimes(1);
    expect(state.update).toHaveBeenCalledExactlyOnceWith({ mood: "happy" }, "42");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(moodlessForm);
  });
});

describe("mood chosen only in the success dialog", () => {
  it("creates without a mood and closing preserves the empty mood", async () => {
    const { pending, onComplete } = await start(moodlessForm);
    expect(state.create).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ mood: undefined })
    );
    state.close?.();
    await pending;
    expect(state.update).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenCalledExactlyOnceWith(moodlessForm);
  });

  it("saves neutral only when it is explicitly confirmed", async () => {
    const { pending, onComplete } = await start(moodlessForm);
    expect(await state.confirm?.("neutral")).toBe(true);
    await pending;
    expect(state.update).toHaveBeenCalledExactlyOnceWith({ mood: "neutral" }, "42");
    expect(onComplete).toHaveBeenCalledExactlyOnceWith({ ...moodlessForm, mood: "neutral" });
  });
});
