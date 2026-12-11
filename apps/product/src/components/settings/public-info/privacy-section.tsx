"use client";

import { useTranslations } from "@daodao/i18n";
import {
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
} from "@daodao/ui/components/form";
import { Switch } from "@daodao/ui/components/switch";
import type { UseFormReturn } from "react-hook-form";
import type { PublicInfoFormValues } from "./schema";

interface IPrivacySectionProps {
  form: UseFormReturn<PublicInfoFormValues>;
  disabled: boolean;
}

const privacyFields = [
  {
    name: "hideConnectionsCount",
    label: "public_info_hide_connections",
    description: "public_info_hide_connections_desc",
  },
  {
    name: "isEmailPublic",
    label: "public_info_show_email",
    description: "public_info_show_email_desc",
  },
] as const;

export const PrivacySection = ({ form, disabled }: IPrivacySectionProps) => {
  const t = useTranslations("app_product");

  return (
    <div className="bg-white rounded-xl overflow-hidden divide-y divide-[#E4EAE9]">
      {privacyFields.map(({ name, label, description }) => (
        <FormField
          key={name}
          control={form.control}
          name={name}
          render={({ field }) => (
            <FormItem>
              <div className="flex items-center gap-3 px-4 py-4">
                <div className="flex-1">
                  <FormLabel className="text-sm font-medium text-text-dark">{t(label)}</FormLabel>
                  <FormDescription className="text-xs text-[#9FB5B8] mt-0.5 leading-relaxed">
                    {t(description)}
                  </FormDescription>
                </div>
                <FormControl>
                  <Switch
                    type="button"
                    checked={field.value ?? false}
                    onCheckedChange={field.onChange}
                    disabled={disabled}
                    className="data-[state=checked]:bg-logo-cyan data-[state=unchecked]:bg-[#D4E8E6]"
                  />
                </FormControl>
              </div>
            </FormItem>
          )}
        />
      ))}
    </div>
  );
};
