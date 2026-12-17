import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePracticeSummaryImage } from "../use-practice-summary-image";

const capture = vi.hoisted(() => vi.fn());
vi.mock("@daodao/shared", () => ({ captureElementAsImage: capture }));
vi.mock("@daodao/i18n", () => ({ useTranslations: () => (key: string) => key }));

function setup() {
  let hook!: ReturnType<typeof usePracticeSummaryImage>;
  function Probe() {
    hook = usePracticeSummaryImage({ practiceName: "reading", timeout: 1000 });
    return null;
  }
  renderToStaticMarkup(<Probe />);
  hook.summaryCardRef.current = {} as HTMLDivElement;
  let ready!: () => void;
  const events: string[] = [];
  vi.stubGlobal("document", {
    fonts: {
      ready: new Promise<void>((resolve) => {
        ready = resolve;
      }),
    },
  });
  const fontsReady = document.fonts.ready;
  void fontsReady.then(() => events.push("fit"));
  capture.mockImplementation(async () => {
    events.push("capture");
    return { src: "data:image/png;base64,test", width: 280, height: 498 };
  });
  return { hook, ready, events };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("summary image font readiness", () => {
  it("captures only after font readiness and the fitting callback", async () => {
    const { hook, ready, events } = setup();
    const pending = hook.generateImage();
    expect(capture).not.toHaveBeenCalled();
    ready();

    expect(await pending).toEqual({ src: "data:image/png;base64,test", width: 280, height: 498 });
    expect(capture).toHaveBeenCalledTimes(1);
    expect(events).toEqual(["fit", "capture"]);
  });

  it("does not start an obsolete capture after reset while fonts are loading", async () => {
    const { hook, ready, events } = setup();
    const pending = hook.generateImage();
    hook.reset();
    ready();

    expect(await pending).toBeNull();
    expect(events).toEqual(["fit"]);
    expect(capture).not.toHaveBeenCalled();
  });
});
