"use client";

import { useTranslations } from "@daodao/i18n";
import { useState } from "react";
import { PracticeExpectedOutcome } from "@/components/practice/detail/practice-expected-outcome";

export function ExpectationPreview() {
  const t = useTranslations("practice");
  const [expectation, setExpectation] = useState({ value: "", shared: false });
  const save = async (value: string, shared: boolean) => setExpectation({ value, shared });
  return (
    <main className="mx-auto max-w-xl space-y-8 p-4">
      <section>
        <h1 className="mb-2 font-semibold">{t("expected_outcome_preview_author")}</h1>
        <PracticeExpectedOutcome
          {...expectation}
          authorId="practice-expectations-preview"
          isOwner
          canEdit
          onSave={save}
        />
      </section>
      <section>
        <h2 className="mb-2 font-semibold">{t("expected_outcome_preview_visitor")}</h2>
        <PracticeExpectedOutcome {...expectation} isOwner={false} canEdit={false} onSave={save} />
      </section>
    </main>
  );
}
