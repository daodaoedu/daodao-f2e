import type { UpdateUserFormDataRequest } from "@daodao/api";
import type { PublicInfoFormValues } from "./schema";

export function buildPublicInfoUpdate(
  values: PublicInfoFormValues,
  initialIntroduction?: string | null
): UpdateUserFormDataRequest {
  return {
    name: values.name,
    location: values.location || undefined,
    personalSlogan: values.personalSlogan,
    // Omit an unchanged introduction, but send an explicit empty string to clear it.
    selfIntroduction:
      values.selfIntroduction === (initialIntroduction ?? "") ? undefined : values.selfIntroduction,
    // 使用空字串清空社群連結
    contactList: {
      x: values.x,
      instagram: values.instagram,
      linkedin: values.linkedin,
      github: values.github,
      website: values.personalUrl,
      threads: values.threads,
    },
  };
}
