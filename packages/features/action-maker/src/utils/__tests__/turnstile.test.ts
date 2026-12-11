import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getTurnstileHeaders,
  requestTurnstileToken,
  type TurnstileApi,
  type TurnstileRenderOptions,
} from "../turnstile";

type Outcome = { kind: "token"; token: string } | { kind: "error" } | { kind: "never" };

/** Fake of Cloudflare's window.turnstile: settles each rendered widget with the given outcome. */
function fakeTurnstile(outcome: Outcome) {
  const rendered: TurnstileRenderOptions[] = [];
  const removed: string[] = [];
  const api: TurnstileApi = {
    render: (_container, options) => {
      rendered.push(options);
      const id = `widget-${rendered.length}`;
      queueMicrotask(() => {
        if (outcome.kind === "token") options.callback(outcome.token);
        if (outcome.kind === "error") options["error-callback"]();
      });
      return id;
    },
    remove: (id) => {
      removed.push(id);
    },
  };
  return { api, rendered, removed };
}

const container = {} as HTMLElement;
const opts = { siteKey: "site-key", action: "action_maker_generate" };

afterEach(() => {
  vi.useRealTimers();
});

describe("requestTurnstileToken", () => {
  it("resolves with the token and removes the widget so the next call gets a fresh one", async () => {
    const { api, rendered, removed } = fakeTurnstile({ kind: "token", token: "tok-1" });

    await expect(requestTurnstileToken(api, container, opts)).resolves.toBe("tok-1");
    expect(rendered[0]).toMatchObject({
      sitekey: "site-key",
      action: "action_maker_generate",
      appearance: "interaction-only",
    });
    expect(removed).toEqual(["widget-1"]);

    await requestTurnstileToken(api, container, opts);
    expect(rendered).toHaveLength(2);
  });

  it("resolves null when the challenge errors, so the request is still attempted", async () => {
    const { api, removed } = fakeTurnstile({ kind: "error" });
    await expect(requestTurnstileToken(api, container, opts)).resolves.toBeNull();
    expect(removed).toEqual(["widget-1"]);
  });

  it("resolves null after the timeout when the challenge never finishes", async () => {
    vi.useFakeTimers();
    const { api, removed } = fakeTurnstile({ kind: "never" });
    const pending = requestTurnstileToken(api, container, { ...opts, timeoutMs: 1000 });
    await vi.advanceTimersByTimeAsync(1000);
    await expect(pending).resolves.toBeNull();
    expect(removed).toEqual(["widget-1"]);
  });

  it("resolves null when rendering throws (e.g. invalid site key)", async () => {
    const api: TurnstileApi = {
      render: () => {
        throw new Error("Invalid sitekey");
      },
      remove: vi.fn(),
    };
    await expect(requestTurnstileToken(api, container, opts)).resolves.toBeNull();
  });
});

describe("getTurnstileHeaders", () => {
  it("sends no Turnstile header when no site key is configured (behaviour unchanged)", async () => {
    await expect(getTurnstileHeaders("action_maker_generate", undefined)).resolves.toEqual({});
    await expect(getTurnstileHeaders("action_maker_generate", "")).resolves.toEqual({});
  });
});
