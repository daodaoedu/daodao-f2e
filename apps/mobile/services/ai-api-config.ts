export const AI_API_PROD_URL = "https://ai.daodao.so";
export const AI_API_DEV_URL = "https://ai-dev.daodao.so";

/**
 * 決定 AI backend 位址（daodao-f2e#872）。
 *
 * - 有設定 EXPO_PUBLIC_AI_API_URL（eas.json 每個 build profile 都有）就照用
 * - 沒設定時：開發 bundle（__DEV__）才退回 ai-dev；release bundle 一律走正式站，
 *   不會再因為漏設 env 而把正式使用者的 token 與資料送到 dev backend
 */
export function resolveAiApiBaseUrl(envUrl: string | undefined, isDevBundle: boolean): string {
  const configured = envUrl?.trim();
  const base = configured || (isDevBundle ? AI_API_DEV_URL : AI_API_PROD_URL);
  return base.replace(/\/+$/, "");
}
