/**
 * Cloudflare Turnstile for the anonymous action-maker AI calls (daodao-worker#36).
 *
 * Turnstile tokens are single-use and expire after 5 minutes, so every worker
 * call renders a fresh widget, waits for its token, and removes it. The widget
 * stays invisible (`appearance: "interaction-only"`) unless Cloudflare needs
 * the visitor to click a checkbox.
 *
 * When NEXT_PUBLIC_TURNSTILE_SITE_KEY is unset, no widget loads and no header
 * is sent; the worker then decides (soft mode allows, enforce mode rejects).
 */

export const TURNSTILE_HEADER = "X-Turnstile-Token";

const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const DEFAULT_TIMEOUT_MS = 30_000;

export interface TurnstileRenderOptions {
  sitekey: string;
  action?: string;
  appearance?: "always" | "execute" | "interaction-only";
  callback: (token: string) => void;
  "error-callback": () => void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
}

/** The subset of `window.turnstile` we use. */
export interface TurnstileApi {
  render: (container: HTMLElement, options: TurnstileRenderOptions) => string | null | undefined;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/**
 * Renders one widget and resolves with its token, or null when the challenge
 * errors, expires, or does not finish within `timeoutMs`. The widget is always
 * removed afterwards so the next call gets a fresh, unused token.
 */
export function requestTurnstileToken(
  api: TurnstileApi,
  container: HTMLElement,
  options: { siteKey: string; action: string; timeoutMs?: number }
): Promise<string | null> {
  return new Promise((resolve) => {
    let settled = false;
    let widgetId: string | null | undefined;

    const finish = (token: string | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (widgetId) {
        try {
          api.remove(widgetId);
        } catch {
          // Widget already gone; nothing to clean up.
        }
      }
      resolve(token);
    };

    const timer = setTimeout(() => finish(null), options.timeoutMs ?? DEFAULT_TIMEOUT_MS);

    try {
      widgetId = api.render(container, {
        sitekey: options.siteKey,
        action: options.action,
        appearance: "interaction-only",
        callback: (token) => finish(token),
        "error-callback": () => finish(null),
        "expired-callback": () => finish(null),
        "timeout-callback": () => finish(null),
      });
      // The callback may fire synchronously (e.g. test keys); clean up now.
      if (settled && widgetId) api.remove(widgetId);
    } catch {
      finish(null);
    }
  });
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () =>
        window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile not available"));
      script.onerror = () => reject(new Error("Failed to load Turnstile"));
      document.head.appendChild(script);
    }).catch((err) => {
      scriptPromise = null; // allow a retry on the next request
      throw err;
    });
  }
  return scriptPromise;
}

/**
 * Headers to attach to a worker AI request. Empty when Turnstile is not
 * configured or a token could not be obtained.
 */
export async function getTurnstileHeaders(
  action: string,
  siteKey: string | undefined = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
): Promise<Record<string, string>> {
  if (!siteKey || typeof window === "undefined") return {};

  let api: TurnstileApi;
  try {
    api = await loadTurnstile();
  } catch {
    return {};
  }

  // Fixed, bottom-centred host so an interactive challenge is visible if needed.
  const container = document.createElement("div");
  container.setAttribute("data-turnstile-host", action);
  container.style.cssText =
    "position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:2147483647;";
  document.body.appendChild(container);
  try {
    const token = await requestTurnstileToken(api, container, { siteKey, action });
    return token ? { [TURNSTILE_HEADER]: token } : {};
  } finally {
    container.remove();
  }
}
