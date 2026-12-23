import { z } from "zod";

const emailSchema = z.string().email();

// Only the public profile response can authorize copying an address.
// Missing fields, including a missing null for "empty", must fail closed.
export function resolveContact(status?: string | null, email?: string | null) {
  if (status === "empty" && email === null) return { kind: "empty" } as const;
  if (status === "available" && email && emailSchema.safeParse(email).success) {
    return { kind: "available", email } as const;
  }
  return { kind: "private" } as const;
}

export function publicProfileUrl({ origin, pathname }: Pick<Location, "origin" | "pathname">) {
  return origin + pathname;
}
