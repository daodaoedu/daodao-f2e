import { z } from "zod";

interface PrivacyValues {
  hideConnectionsCount: boolean;
  isEmailPublic: boolean;
  contactEmail: string;
}

export function isPrivacyOnlyEdit(changedFields: readonly string[], hasPhoto: boolean) {
  return (
    !hasPhoto &&
    changedFields.length > 0 &&
    changedFields.every(
      (field) =>
        field === "hideConnectionsCount" || field === "isEmailPublic" || field === "contactEmail"
    )
  );
}

export function buildPrivacyUpdate(
  values: PrivacyValues,
  changedFields: readonly string[],
  supportsContactEmail: boolean
): Partial<PrivacyValues> {
  const update: Partial<PrivacyValues> = {};
  if (changedFields.includes("hideConnectionsCount")) {
    update.hideConnectionsCount = values.hideConnectionsCount;
  }
  if (changedFields.includes("isEmailPublic")) {
    update.isEmailPublic = values.isEmailPublic;
  }
  if (supportsContactEmail && changedFields.includes("contactEmail")) {
    update.contactEmail = values.contactEmail.trim();
  }
  return update;
}

const socialKeys = ["x", "instagram", "linkedin", "github", "threads", "personalUrl"] as const;
type SocialValues = Record<(typeof socialKeys)[number], string>;
type ContactMessages = Record<"x" | "contactEmail", string>;
const xSchema = z
  .string()
  .max(2048)
  .url()
  .regex(/^https?:\/\//i);
const emailSchema = z.string().max(255).email();

export function prepareContactUpdate(
  values: PrivacyValues & SocialValues,
  changedFields: readonly string[],
  supportsContactEmail: boolean,
  messages: ContactMessages
) {
  const privacyUpdate = buildPrivacyUpdate(values, changedFields, supportsContactEmail);
  // An old invalid link must not block a separate edit or be rewritten on save.
  const contactList: Partial<
    Record<Exclude<keyof SocialValues, "personalUrl"> | "website", string>
  > = {};
  for (const key of socialKeys) {
    if (changedFields.includes(key)) {
      contactList[key === "personalUrl" ? "website" : key] = values[key];
    }
  }
  const errors: Partial<ContactMessages> = {};
  if (contactList.x && !xSchema.safeParse(contactList.x).success) errors.x = messages.x;
  if (privacyUpdate.contactEmail && !emailSchema.safeParse(privacyUpdate.contactEmail).success) {
    errors.contactEmail = messages.contactEmail;
  }
  return {
    privacyUpdate,
    contactList: Object.keys(contactList).length ? contactList : undefined,
    errors,
  };
}
