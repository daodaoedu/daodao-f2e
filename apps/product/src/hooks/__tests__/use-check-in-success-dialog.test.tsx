import type { DialogConfig } from "@daodao/ui/components/animate-ui/components/radix/dialog-manager";
import { Button } from "@daodao/ui/components/button";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { CHECK_IN_MOOD_OPTIONS } from "@/constants/mood";
import { useCheckInSuccessDialog } from "../use-check-in-success-dialog";

const state = vi.hoisted(() => ({
  config: undefined as DialogConfig | undefined,
  selectMood: undefined as ((value: string) => void) | undefined,
  open: vi.fn(),
  update: vi.fn(),
}));

vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@daodao/i18n/navigation", () => ({ useRouter: () => ({ back: vi.fn() }) }));
vi.mock("@daodao/ui/components/animate-ui/components/radix/dialog", () => ({
  useDialogManager: () => ({ open: state.open, update: state.update }),
}));
vi.mock("@daodao/ui/components/radio-group", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@daodao/ui/components/radio-group")>();
  return {
    ...actual,
    RadioGroup: (props: React.ComponentProps<typeof actual.RadioGroup>) => {
      state.selectMood = props.onValueChange;
      return createElement(actual.RadioGroup, props);
    },
  };
});

function setup(onConfirmMood = vi.fn().mockResolvedValue(true)) {
  let openSuccessDialog!: ReturnType<typeof useCheckInSuccessDialog>["openSuccessDialog"];
  function Probe() {
    openSuccessDialog = useCheckInSuccessDialog({}).openSuccessDialog;
    return null;
  }
  renderToStaticMarkup(<Probe />);
  const result = openSuccessDialog(25, 50, undefined, onConfirmMood);
  const markup = renderToStaticMarkup(state.config?.content);
  return { result, markup, onConfirmMood };
}

function renderCompleteButton() {
  const action = state.config?.actions?.[0];
  if (!action) throw new Error("Missing completion action");
  const { label, ...props } = action;
  return renderToStaticMarkup(<Button {...props}>{label}</Button>);
}

beforeEach(() => {
  vi.clearAllMocks();
  state.config = undefined;
  state.selectMood = undefined;
  state.open.mockImplementation((config: DialogConfig) => {
    state.config = config;
    return { id: "success-dialog", close: vi.fn() };
  });
  state.update.mockImplementation((id: string, config: Partial<DialogConfig>) => {
    expect(id).toBe("success-dialog");
    if (!state.config) throw new Error("Cannot update a dialog before it is opened");
    state.config = { ...state.config, ...config };
  });
});

describe("check-in success mood requirement", () => {
  it("starts with all five moods unselected and the native Complete button disabled", async () => {
    const { markup, result, onConfirmMood } = setup();
    expect(markup).toContain("mood_follow_up_title");
    expect(markup.match(/aria-checked="false"/g)).toHaveLength(5);
    expect(markup).not.toContain('aria-checked="true"');
    expect(renderCompleteButton()).toContain('disabled=""');
    expect(onConfirmMood).not.toHaveBeenCalled();
    state.config?.onClose?.();
    await expect(result).resolves.toEqual({ value: "close", index: -1 });
  });

  it.each(
    CHECK_IN_MOOD_OPTIONS.map(({ id }) => id)
  )("enables Complete after selecting %s, including neutral", async (mood) => {
    const { result, onConfirmMood } = setup();
    expect(state.selectMood).toBeTypeOf("function");
    state.selectMood?.(mood);
    expect(onConfirmMood).not.toHaveBeenCalled();
    expect(state.config?.actions?.[0]?.disabled).toBe(false);
    expect(renderCompleteButton()).not.toContain('disabled=""');
    await state.config?.actions?.[0]?.onClick();
    expect(onConfirmMood).toHaveBeenCalledExactlyOnceWith(mood);
    state.config?.onClose?.();
    await expect(result).resolves.toEqual({ value: "complete", index: 0 });
  });

  it("resets the requirement when a new success dialog is opened", async () => {
    const first = setup();
    state.selectMood?.("happy");
    state.config?.onClose?.();
    await first.result;
    const second = setup();
    expect(second.markup).not.toContain('aria-checked="true"');
    expect(renderCompleteButton()).toContain('disabled=""');
    state.config?.onClose?.();
    await second.result;
  });
  it("blocks an unselected completion even if its callback is invoked", async () => {
    const { result, onConfirmMood } = setup();
    expect(await state.config?.actions?.[0]?.onClick()).toBe(false);
    expect(onConfirmMood).not.toHaveBeenCalled();
    state.config?.onClose?.();
    await expect(result).resolves.toEqual({ value: "close", index: -1 });
  });

  it("locks dismissal, moods and completion while saving and ignores repeated clicks", async () => {
    let finish!: (saved: boolean) => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          finish = resolve;
        })
    );
    const { result } = setup(onConfirm);
    state.selectMood?.("happy");
    const complete = state.config?.actions?.[0]?.onClick;
    const pending = complete?.();
    expect(state.config).toMatchObject({
      dismissible: false,
      closeOnEscape: false,
      showCloseButton: false,
    });
    expect(state.config?.actions?.[0]?.disabled).toBe(true);
    expect(renderToStaticMarkup(state.config?.content)).toContain('aria-busy="true"');
    const radioButtons = renderToStaticMarkup(state.config?.content).match(
      /<button[^>]*role="radio"[^>]*>/g
    );
    expect(radioButtons).toHaveLength(5);
    for (const radio of radioButtons ?? []) expect(radio).toContain('disabled=""');
    state.selectMood?.("neutral");
    expect(await complete?.()).toBe(false);
    state.config?.onClose?.();
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("happy");
    finish(true);
    await pending;
    await expect(result).resolves.toEqual({ value: "complete", index: 0 });
  });

  it.each([
    false,
    "reject",
  ])("retains the selected mood and allows retry after %s", async (failure) => {
    const confirm = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    if (failure === "reject")
      confirm
        .mockReset()
        .mockRejectedValueOnce(new Error("callback failed"))
        .mockResolvedValueOnce(true);
    const { result } = setup(confirm);
    const settled = vi.fn();
    void result.then(settled);
    state.selectMood?.("neutral");
    expect(await state.config?.actions?.[0]?.onClick()).toBe(false);
    expect(settled).not.toHaveBeenCalled();
    expect(state.config).toMatchObject({
      dismissible: true,
      closeOnEscape: true,
      showCloseButton: true,
    });
    expect(state.config?.actions?.[0]?.disabled).toBe(false);
    expect(renderToStaticMarkup(state.config?.content)).toContain('aria-checked="true"');
    await state.config?.actions?.[0]?.onClick();
    expect(confirm.mock.calls).toEqual([["neutral"], ["neutral"]]);
    await expect(result).resolves.toEqual({ value: "complete", index: 0 });
  });
});
