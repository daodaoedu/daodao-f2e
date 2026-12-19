"use client";

import { useTranslations } from "@daodao/i18n";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@daodao/ui/components/animate-ui/components/radix/sheet";
import { Button } from "@daodao/ui/components/button";
import { ChevronDown } from "lucide-react";

export function LighthouseSampleCheckin({
  learner,
  practice,
  date,
}: {
  learner: string;
  practice: string;
  date: string;
}) {
  const t = useTranslations("lighthouse");
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">{t("sample_open_checkin")}</Button>
      </SheetTrigger>
      <SheetContent className="w-full max-w-lg overflow-y-auto rounded-none sm:rounded-l-3xl">
        <SheetHeader className="border-b p-5 text-left sm:p-6" showCloseButton={false}>
          <p className="pr-20 text-xs font-semibold text-primary-darker">{t("checkin_records")}</p>
          <SheetTitle className="pr-20 text-left text-xl font-semibold">{learner}</SheetTitle>
          <SheetDescription className="text-sm text-muted-foreground">
            {practice} · {date}
          </SheetDescription>
          <SheetClose asChild>
            <Button variant="ghost" size="sm" className="absolute right-4 top-4">
              {t("close")}
            </Button>
          </SheetClose>
        </SheetHeader>
        <article className="space-y-5 px-5 pb-6 sm:px-6" aria-label={t("checkin_records")}>
          <section>
            <h3 className="text-sm font-semibold text-primary-darker">
              {t("sample_feedback_requested")}
            </h3>
            <p className="mt-2 text-sm leading-6">{t("sample_checkin_text")}</p>
          </section>
          <details className="group rounded-2xl border border-primary-lighter bg-primary-palest p-4">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-sm font-semibold text-primary-darker focus-visible:outline-2 focus-visible:outline-offset-4 [&::-webkit-details-marker]:hidden">
              {t("sample_view_reply")}
              <ChevronDown
                className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </summary>
            <blockquote className="mt-3 border-l-2 border-primary-lighter pl-3 text-sm leading-6">
              {t("sample_reply_text", { learner })}
            </blockquote>
            <p className="mt-3 text-xs leading-5 text-muted-foreground">
              {t("sample_reply_context")}
            </p>
          </details>
        </article>
      </SheetContent>
    </Sheet>
  );
}
