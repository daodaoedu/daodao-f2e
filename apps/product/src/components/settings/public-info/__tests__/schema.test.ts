import { describe, expect, it } from "vitest";
import { publicInfoFormSchema } from "../schema";

describe("public info profile fields", () => {
  it("accepts a blank title or normalizes a professional title up to 80 characters", () => {
    const { professionalTitle } = publicInfoFormSchema.shape;
    expect(professionalTitle.parse("")).toBe("");
    expect(professionalTitle.parse(" 職涯諮詢師 ")).toBe("職涯諮詢師");
    expect(professionalTitle.safeParse("a".repeat(81)).success).toBe(false);
  });
  it.each([
    "bad",
    "javascript:alert(1)",
    "ftp://x.com/member",
    "https://",
  ])("rejects invalid X link %s", (link) => {
    expect(publicInfoFormSchema.shape.x.safeParse(link).success).toBe(false);
  });
  it("accepts HTTP links and explicit clearing", () => {
    const { x, contactEmail } = publicInfoFormSchema.shape;
    expect(x.parse("https://x.com/member")).toBe("https://x.com/member");
    expect(x.parse("")).toBe("");
    expect(contactEmail.parse("  ")).toBe("");
    expect(contactEmail.parse(" person+work@example.test ")).toBe("person+work@example.test");
    expect(contactEmail.safeParse("invalid").success).toBe(false);
    expect(contactEmail.safeParse(`${"x".repeat(250)}@example.test`).success).toBe(false);
  });
});
