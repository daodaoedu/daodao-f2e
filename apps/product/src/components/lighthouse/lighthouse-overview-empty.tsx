"use client";

import { useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { CustomLink } from "@daodao/ui/components/custom-link";
import { BookOpenText, RadioTower } from "lucide-react";
import { LighthouseDemoVisibilitySwitch } from "./lighthouse-demo-visibility";
import { useLighthouseOrganization } from "./lighthouse-organization-context";
import { lighthouseSampleHref } from "./lighthouse-sample-paths";

export function LighthouseOverviewEmpty({ showDemo }: { showDemo: boolean }) {
  const t = useTranslations("lighthouse");
  const { href } = useLighthouseOrganization();

  return (
    <section className="mt-6 rounded-3xl border border-dashed border-primary-lighter bg-white px-6 py-12 text-center">
      <RadioTower className="mx-auto size-8 text-primary-darker" aria-hidden="true" />
      <h2 className="mt-4 text-lg font-semibold">{t("sample_empty_title")}</h2>
      {showDemo && (
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          {t("sample_empty_description")}
        </p>
      )}
      <footer className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <CustomLink href={href("/lighthouse/programs?create=series")}>
            {t("programs_empty_title")}
          </CustomLink>
        </Button>
        {showDemo && (
          <Button asChild variant="outline">
            <CustomLink href={href(lighthouseSampleHref())}>
              <BookOpenText className="size-4" aria-hidden="true" />
              {t("sample_open")}
            </CustomLink>
          </Button>
        )}
      </footer>
      <div className="mt-3 flex justify-center">
        <LighthouseDemoVisibilitySwitch />
      </div>
    </section>
  );
}
