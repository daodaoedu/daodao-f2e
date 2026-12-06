"use client";

import { useLocale, useTranslations } from "@daodao/i18n";
import { getShareAPI } from "@daodao/shared";
import { Button } from "@daodao/ui/components/button";
import { Popover, PopoverContent, PopoverTrigger } from "@daodao/ui/components/popover";
import { toast } from "@daodao/ui/components/sonner";
import { Link2 } from "lucide-react";
import { useState } from "react";

const copyButtonClassName = "h-7 gap-1 px-2 text-xs";

interface CopyCohortCheckInLinkProps {
  cohortId: number;
  templates?: ReadonlyArray<{ id: number; title: string; boundCohortIds: readonly number[] }>;
}

export function CopyCohortCheckInLink({ cohortId, templates }: CopyCohortCheckInLinkProps) {
  const locale = useLocale();
  const t = useTranslations("lighthouse");
  const productT = useTranslations("app_product");
  const [open, setOpen] = useState(false);

  const bound = templates?.filter((template) => template.boundCohortIds.includes(cohortId)) ?? [];
  async function copyLink(templateId: number) {
    const url = `/${locale}/cohorts/${cohortId}/templates/${templateId}/check-in`;
    const copied = await getShareAPI({ url }).copyLink?.();
    if (copied) toast.success(t("check_in_link_copied"));
    else toast.error(productT("share_link_copy_failed"));
  }

  const label = (
    <>
      <Link2 aria-hidden="true" className="size-3.5" />
      {t("copy_check_in_link")}
    </>
  );
  if (bound.length <= 1) {
    const template = bound[0];
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={copyButtonClassName}
        disabled={!template}
        title={templates && !template ? t("cohort_no_templates_warning") : undefined}
        onClick={() => template && copyLink(template.id)}
      >
        {label}
      </Button>
    );
  }
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className={copyButtonClassName}>
          {label}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={12}
        aria-label={t("copy_check_in_link")}
        className="max-h-(--radix-popover-content-available-height) w-48 max-w-(--radix-popover-content-available-width) overflow-y-auto rounded-xl p-1"
      >
        {bound.map((template) => (
          <Button
            key={template.id}
            variant="ghost"
            size="sm"
            animation="none"
            className="h-auto min-h-8 w-full justify-start rounded-lg px-2.5 py-1.5 text-left wrap-anywhere whitespace-normal hover:bg-accent hover:text-text-dark"
            onClick={() => {
              setOpen(false);
              void copyLink(template.id);
            }}
          >
            {template.title}
          </Button>
        ))}
      </PopoverContent>
    </Popover>
  );
}
