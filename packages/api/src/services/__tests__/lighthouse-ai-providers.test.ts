import { expect, it, vi } from "vitest";
import { LIGHTHOUSE_AI_PROVIDERS, lighthouseAiCredentialSchema } from "../cohort";

vi.mock("../../client", () => ({ client: {} }));

it("offers only supported organization key providers and rejects retired Groq credentials", () => {
  const supported = ["openai", "anthropic", "gemini", "openrouter"];
  expect(LIGHTHOUSE_AI_PROVIDERS).toEqual(supported);
  const accepts = (provider: string) =>
    lighthouseAiCredentialSchema.safeParse({
      organizationId: 9,
      provider,
      status: "verified",
      keyLast4: "1234",
      lastTestedAt: null,
      lastTestError: null,
      updatedAt: null,
      updatedBy: null,
    }).success;
  expect(accepts("groq")).toBe(false);
  for (const provider of supported) expect(accepts(provider)).toBe(true);
});
