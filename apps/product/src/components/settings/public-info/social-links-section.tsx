"use client";

import { useTranslations } from "@daodao/i18n";
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@daodao/ui/components/form";
import { Input } from "@daodao/ui/components/input";
import { cn } from "@daodao/ui/lib/utils";
import type { UseFormReturn } from "react-hook-form";
import type { PublicInfoFormValues } from "./schema";

interface ISocialLinksSectionProps {
  form: UseFormReturn<PublicInfoFormValues>;
}

export const SocialLinksSection = ({ form }: ISocialLinksSectionProps) => {
  const t = useTranslations("app_product");

  return (
    <div className="bg-white rounded-xl p-4 space-y-4">
      <h3 className="text-base font-medium text-text-dark mb-4">{t("public_info_social_title")}</h3>

      {/* 個人網址 */}
      <FormField
        control={form.control}
        name="personalUrl"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">
              {t("public_info_personal_url")}
            </FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_personal_url_placeholder")}
                type="url"
                className={cn(
                  form.formState.errors.personalUrl && "border-red focus-visible:border-red"
                )}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* X */}
      <FormField
        control={form.control}
        name="x"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">X</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_social_url_placeholder", { platform: "X" })}
                type="url"
                maxLength={2048}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={cn(form.formState.errors.x && "border-red focus-visible:border-red")}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Instagram */}
      <FormField
        control={form.control}
        name="instagram"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">Instagram</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_social_url_placeholder", { platform: "Instagram" })}
                type="url"
                className={cn(
                  form.formState.errors.instagram && "border-red focus-visible:border-red"
                )}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* LinkedIn */}
      <FormField
        control={form.control}
        name="linkedin"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">LinkedIn</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_social_url_placeholder", { platform: "LinkedIn" })}
                type="url"
                className={cn(
                  form.formState.errors.linkedin && "border-red focus-visible:border-red"
                )}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Github */}
      <FormField
        control={form.control}
        name="github"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">Github</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_social_url_placeholder", { platform: "Github" })}
                type="url"
                className={cn(
                  form.formState.errors.github && "border-red focus-visible:border-red"
                )}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />

      {/* Threads */}
      <FormField
        control={form.control}
        name="threads"
        render={({ field }) => (
          <FormItem>
            <FormLabel className="block font-medium text-text-dark mb-3">Threads</FormLabel>
            <FormControl>
              <Input
                {...field}
                placeholder={t("public_info_social_url_placeholder", { platform: "Threads" })}
                type="url"
                className={cn(
                  form.formState.errors.threads && "border-red focus-visible:border-red"
                )}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </div>
  );
};
