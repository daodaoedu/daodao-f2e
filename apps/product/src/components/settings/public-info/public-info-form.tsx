"use client";

import {
  type UpdateUserFormDataRequest,
  useCities,
  useCurrentUser,
  useMutate,
  useUserMutations,
} from "@daodao/api";
import { useLocale, useTranslations } from "@daodao/i18n";
import { Button } from "@daodao/ui/components/button";
import { Form } from "@daodao/ui/components/form";
import { toast } from "@daodao/ui/components/sonner";
import { useNavigationBlockerEffect } from "@daodao/ui/hooks/navigation-blocker";
import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { mutate as globalMutate } from "swr";
import { useServerErrorMessage } from "@/lib/server-error/use-server-error-message";
import { AvatarUploadSection } from "./avatar-upload-section";
import { BasicInfoSection } from "./basic-info-section";
import { IntroductionSection } from "./introduction-section";
import { PrivacySection } from "./privacy-section";
import { createPublicInfoFormSchema, type PublicInfoFormValues } from "./schema";
import { SocialLinksSection } from "./social-links-section";

export const PublicInfoForm = () => {
  const locale = useLocale();
  const t = useTranslations("app_product");
  const { errorMessage: serverErrorMessage, fieldMessage: serverFieldMessage } =
    useServerErrorMessage();
  const { data: userData, isLoading, error: userError } = useCurrentUser();
  const contactEmail =
    userData?.data && "contactEmail" in userData.data ? userData.data.contactEmail : undefined;
  const supportsContactEmail = contactEmail === null || typeof contactEmail === "string";
  const canUpdateEmailVisibility = supportsContactEmail || userData?.data?.isEmailPublic === true;
  const { updateCurrentUserWithFormData } = useUserMutations();
  const mutate = useMutate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  // 使用 search 參數精確搜尋用戶的城市，以獲取 countryCode
  const userLocation = userData?.data?.location;
  const { data: citiesData, isLoading: isCitiesLoading } = useCities({
    search: userLocation || undefined,
    locale: locale === "en" ? "en" : "zh-TW",
  });

  const form = useForm<PublicInfoFormValues>({
    resolver: zodResolver(createPublicInfoFormSchema(t)),
    defaultValues: {
      photoURL: "",
      name: "",
      professionalTitle: "",
      customId: "",
      country: "",
      location: "",
      personalSlogan: "",
      selfIntroduction: "",
      personalUrl: "",
      x: "",
      instagram: "",
      linkedin: "",
      github: "",
      threads: "",
      hideConnectionsCount: false,
      contactEmail: "",
      isEmailPublic: false,
    },
  });

  // 當用戶資料載入完成時，更新表單預設值
  useEffect(() => {
    if (userData?.data) {
      const user = userData.data;
      const contactList = user.contactList;

      // 若 user 有設定 location，需等 citiesData 載入後才能解出 countryCode
      // 避免先以 country:"" 重置，導致城市 select 顯示空白
      if (user.location && isCitiesLoading) return;

      // 根據 location 找到對應的 countryCode
      let countryCode = "";
      if (user.location && citiesData?.data) {
        const city = citiesData.data.find((c) => c.code === user.location);
        if (city?.countryCode) {
          countryCode = city.countryCode;
        }
      }

      form.reset({
        photoURL: user.photoURL || "",
        name: user.name || "",
        professionalTitle: user.professionalTitle ?? "",
        customId: user.customId || "",
        country: countryCode,
        location: user.location || "",
        personalSlogan: user.personalSlogan || "",
        selfIntroduction: user.selfIntroduction || "",
        personalUrl: contactList?.website || "",
        x: contactList?.x ?? "",
        instagram: contactList?.instagram || "",
        linkedin: contactList?.linkedin || "",
        github: contactList?.github || "",
        threads: contactList?.threads || "",
        hideConnectionsCount: user.hideConnectionsCount ?? false,
        contactEmail: typeof contactEmail === "string" ? contactEmail : "",
        isEmailPublic: user.isEmailPublic ?? false,
      });
    }
  }, [userData, citiesData, contactEmail, form.reset, isCitiesLoading]);

  const savePublicInfo = async (updateData: UpdateUserFormDataRequest, photo?: File) => {
    setIsSubmitting(true);

    try {
      const response = await updateCurrentUserWithFormData(updateData, photo);
      if (updateData.contactEmail !== undefined) {
        const saved = response.data;
        if (
          !saved ||
          !("contactEmail" in saved) ||
          (saved.contactEmail ?? "") !== updateData.contactEmail
        ) {
          form.setError("contactEmail", { type: "server", message: t("update_failed_retry") });
          toast.error(t("update_failed_retry"));
          return;
        }
      }

      // 刷新用戶資料
      await mutate(["/api/v1/users/me"] as const);
      globalMutate("/api/v1/users/settings-summary");

      // 成功
      toast.success(t("public_info_updated"));
      form.reset({
        ...form.getValues(),
        ...(updateData.contactEmail !== undefined && { contactEmail: updateData.contactEmail }),
      });
      setAvatarFile(null); // 清除頭像檔案
    } catch (error) {
      console.error("Failed to update user:", error);

      // 處理錯誤
      let errorMessage = t("update_failed_retry");

      if (error instanceof Error) {
        errorMessage = error.message;

        // 處理驗證錯誤詳情
        const errorWithDetails = error as Error & {
          details?: Array<{ path?: string; message?: string }>;
        };
        if (errorWithDetails.details && Array.isArray(errorWithDetails.details)) {
          errorWithDetails.details.forEach((detail) => {
            if (detail.path && detail.message) {
              // 將錯誤設置到對應的表單欄位
              const formFieldMap: Record<string, keyof PublicInfoFormValues> = {
                name: "name",
                professionalTitle: "professionalTitle",
                contactEmail: "contactEmail",
                photoURL: "photoURL",
                location: "location",
                personalSlogan: "personalSlogan",
                selfIntroduction: "selfIntroduction",
                customId: "customId",
              };

              const formField = formFieldMap[detail.path];
              if (formField) {
                form.setError(formField, {
                  type: "server",
                  message: serverFieldMessage(detail.message),
                });
              }
            }
          });

          // 使用第一個具體錯誤訊息作為 toast 訊息
          const firstDetail = errorWithDetails.details[0];
          if (firstDetail?.message) {
            errorMessage = firstDetail.message;
          }
        }
      }

      // zh-TW 維持上面挑出的 server 訊息；其他語系依 code／status 轉換（daodao#353）
      toast.error(
        serverErrorMessage(error, t("update_failed_retry"), { detailMessage: errorMessage })
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (values: PublicInfoFormValues) => {
    const currentUser = userData?.data;
    const updateData: UpdateUserFormDataRequest = {
      name: values.name,
      location: values.location || undefined,
      personalSlogan: values.personalSlogan,
      selfIntroduction: values.selfIntroduction || undefined,
      hideConnectionsCount: values.hideConnectionsCount ?? false,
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

    if (supportsContactEmail && form.getFieldState("contactEmail").isDirty) {
      updateData.contactEmail = values.contactEmail;
    }
    if (canUpdateEmailVisibility && form.getFieldState("isEmailPublic").isDirty) {
      updateData.isEmailPublic = values.isEmailPublic;
    }
    if (values.professionalTitle !== (currentUser?.professionalTitle ?? "")) {
      updateData.professionalTitle = values.professionalTitle;
    }
    if (values.customId && values.customId !== currentUser?.customId) {
      updateData.customId = values.customId;
    }

    return savePublicInfo(updateData, avatarFile ?? undefined);
  };

  const { dirtyFields } = form.formState;
  const changedFields = Object.keys(dirtyFields);
  const onlyContactOrPrivacyChanged =
    !avatarFile &&
    changedFields.length > 0 &&
    changedFields.every(
      (field) =>
        field === "hideConnectionsCount" || field === "isEmailPublic" || field === "contactEmail"
    );

  const saveContactAndPrivacy = async () => {
    const contactEmailChanged = supportsContactEmail && dirtyFields.contactEmail;
    if (contactEmailChanged && !(await form.trigger("contactEmail", { shouldFocus: true }))) return;

    await savePublicInfo({
      hideConnectionsCount: dirtyFields.hideConnectionsCount
        ? form.getValues("hideConnectionsCount")
        : undefined,
      contactEmail: contactEmailChanged ? form.getValues("contactEmail").trim() : undefined,
      isEmailPublic:
        canUpdateEmailVisibility && dirtyFields.isEmailPublic
          ? form.getValues("isEmailPublic")
          : undefined,
    });
  };

  useNavigationBlockerEffect(form.formState.isDirty);

  // 載入中狀態
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-text-dark">{t("loading")}</p>
      </div>
    );
  }

  // 錯誤狀態
  if (userError) {
    return (
      <div className="flex items-center justify-center py-12">
        <p className="text-red">{t("public_info_load_failed")}</p>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={(event) => {
          if (onlyContactOrPrivacyChanged) {
            event.preventDefault();
            void saveContactAndPrivacy();
            return;
          }
          void form.handleSubmit(handleSubmit)(event);
        }}
        className="space-y-6"
      >
        <AvatarUploadSection
          form={form}
          avatarFile={avatarFile}
          onAvatarFileChange={setAvatarFile}
        />

        <BasicInfoSection form={form} initialCustomId={userData?.data?.customId || ""} />

        <IntroductionSection form={form} />

        <SocialLinksSection form={form} />

        <PrivacySection
          form={form}
          disabled={isSubmitting}
          supportsContactEmail={supportsContactEmail}
          canUpdateEmailVisibility={canUpdateEmailVisibility}
        />

        {/* 儲存按鈕 */}
        <footer className="fixed bottom-20 left-0 right-0 z-20 flex justify-center gap-6 border-t border-light-gray bg-very-light-gray p-6 md:bottom-0">
          <Button
            type="submit"
            variant="orange"
            className="w-full sm:max-w-[288px]"
            disabled={isSubmitting}
          >
            {isSubmitting ? t("saving") : t("save")}
          </Button>
        </footer>
      </form>
    </Form>
  );
};
