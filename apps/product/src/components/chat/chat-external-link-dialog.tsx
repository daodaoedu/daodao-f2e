"use client";

import { useTranslations } from "@daodao/i18n";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@daodao/ui/components/animate-ui/components/radix/dialog";
import { Button } from "@daodao/ui/components/button";

interface ChatExternalLinkDialogProps {
  /** 待確認前往的外部網址；null 時關閉 */
  url: string | null;
  onCancel: () => void;
  onConfirm: (url: string) => void;
}

/** 聊天室外部連結提醒：點擊訊息內網址時先提醒，確認後才另開分頁（#1257） */
export function ChatExternalLinkDialog({
  url,
  onCancel,
  onConfirm,
}: Readonly<ChatExternalLinkDialogProps>) {
  const t = useTranslations("messages");

  return (
    <Dialog open={url !== null} onOpenChange={(open) => !open && onCancel()}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-[rgba(15,48,54,0.35)]"
        className="w-[300px] max-w-[calc(100%-40px)] gap-0 rounded-2xl border-0 bg-white px-[22px] pt-[22px] pb-[18px] shadow-[0_18px_44px_rgba(15,48,54,0.22)] sm:max-w-[calc(100%-40px)]"
        data-chat-external-link-dialog
      >
        <DialogHeader className="gap-0 pt-0 text-left">
          <DialogTitle className="mb-1.5 text-left text-[15px] leading-[normal] font-bold text-[oklch(0.287_0.041_210.8)]">
            {t("external_link_title")}
          </DialogTitle>
          <DialogDescription className="mb-2.5 text-[13px] leading-[1.7] text-[oklch(0.445_0.056_192/0.75)]">
            {t("external_link_message")}
          </DialogDescription>
        </DialogHeader>
        <p className="mb-[18px] max-h-24 overflow-y-auto rounded-lg bg-[oklch(0.962_0.032_211.1)] px-3 py-2 text-[12.5px] leading-[1.5] break-all text-[oklch(0.445_0.056_192)]">
          {url}
        </p>
        <DialogFooter className="flex-row justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            onClick={onCancel}
            className="h-auto rounded-full border border-[#E4EAE9] bg-white px-4 py-2 text-[13px] font-normal text-[oklch(0.445_0.056_192)] hover:bg-[oklch(0.962_0.032_211.1)] hover:text-[oklch(0.445_0.056_192)]"
          >
            {t("external_link_cancel")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => url && onConfirm(url)}
            className="h-auto rounded-full border-0 bg-logo-cyan px-4 py-2 text-[13px] font-semibold text-white hover:bg-logo-cyan/90 hover:text-white"
          >
            {t("external_link_confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
