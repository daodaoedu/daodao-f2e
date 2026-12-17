"use client";

import { useTranslations } from "@daodao/i18n";
import { type CapturedImageData, captureElementAsImage } from "@daodao/shared";
import { useCallback, useEffect, useRef, useState } from "react";

interface UsePracticeSummaryImageOptions {
  /** 實踐名稱，用於下載檔案命名 */
  practiceName: string;
  /** 圖片生成超時時間（毫秒），預設 10000 */
  timeout?: number;
  /** 圖片擷取的最低倍率 */
  minScale?: number;
  /** 重新擷取失敗時保留上一張預覽 */
  retainImageOnError?: boolean;
}

interface UsePracticeSummaryImageReturn {
  /** 摘要卡片的 ref，需要綁定到 PracticeSummaryCard */
  summaryCardRef: React.RefObject<HTMLDivElement | null>;
  /** 是否正在生成圖片 */
  isGenerating: boolean;
  /** 錯誤訊息 */
  error: string | null;
  /** 生成的圖片資料 */
  imageData: CapturedImageData | null;
  /** 生成圖片 */
  generateImage: () => Promise<CapturedImageData | null>;
  /** 下載圖片 */
  downloadImage: () => Promise<void>;
  /** 重置狀態 */
  reset: () => void;
}

/**
 * 消毒檔案名稱，移除不安全字元
 * @param name 原始檔案名稱
 * @returns 安全的檔案名稱
 */
const sanitizeFilename = (name: string): string => {
  return (
    name
      .replace(/[/\\?%*:|"<>]/g, "-") // 移除不安全字元
      .replace(/^\.+/, "") // 移除開頭的點
      .replace(/\.+$/, "") // 移除結尾的點
      .replace(/\s+/g, "_") // 空白轉底線
      .slice(0, 50)
      .trim() || "practice"
  ); // 確保不為空
};

/**
 * 實踐摘要圖片生成 Hook
 * @description 處理實踐摘要卡片的圖片擷取、下載功能
 */
export const usePracticeSummaryImage = ({
  practiceName,
  timeout = 10000,
  minScale,
  retainImageOnError = false,
}: UsePracticeSummaryImageOptions): UsePracticeSummaryImageReturn => {
  const t = useTranslations("practice");
  const summaryCardRef = useRef<HTMLDivElement | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageData, setImageData] = useState<CapturedImageData | null>(null);
  // A timeout, reset or newer selection must invalidate only the older capture.
  const generationRef = useRef(0);
  useEffect(
    () => () => {
      generationRef.current += 1;
    },
    []
  );

  /**
   * 生成圖片
   * @returns 生成的圖片資料，如果失敗則返回 null
   */
  const generateImage = useCallback(async (): Promise<CapturedImageData | null> => {
    if (!summaryCardRef.current) {
      setError(t("summary_image_error_element_missing"));
      return null;
    }

    const element = summaryCardRef.current;
    const generation = ++generationRef.current;
    setIsGenerating(true);
    setError(null);
    if (!retainImageOnError) setImageData(null);

    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const timedOut = new Promise<null>((resolve) => {
      timeoutId = setTimeout(() => {
        if (generation === generationRef.current) {
          generationRef.current += 1;
          setIsGenerating(false);
          setError(t("summary_image_error_timeout"));
        }
        resolve(null);
      }, timeout);
    });

    try {
      const captureWhenReady = async () => {
        await document.fonts.ready;
        // Let font-ready fitting callbacks finish even in background tabs.
        await Promise.resolve();
        if (generation !== generationRef.current || summaryCardRef.current !== element) return null;
        return captureElementAsImage(element, undefined, minScale);
      };
      const result = await Promise.race([captureWhenReady(), timedOut]);

      // 清除超時計時器
      clearTimeout(timeoutId);

      // 如果已經超時取消，忽略結果
      if (generation !== generationRef.current) {
        return null;
      }

      if (!result) {
        setError(t("summary_image_error_generation_failed"));
        if (!retainImageOnError) setImageData(null);
        return null;
      }

      setImageData(result);
      return result;
    } catch (err) {
      // 清除超時計時器
      clearTimeout(timeoutId);

      // 如果已經超時取消，忽略錯誤
      if (generation !== generationRef.current) {
        return null;
      }

      const errorMessage = err instanceof Error ? err.message : t("summary_image_error_unknown");
      setError(errorMessage);
      if (!retainImageOnError) setImageData(null);
      return null;
    } finally {
      // 只有在未取消時才設置 isGenerating 為 false
      if (generation === generationRef.current) {
        setIsGenerating(false);
      }
    }
  }, [timeout, minScale, retainImageOnError, t]);

  /**
   * 下載圖片
   * 如果尚未生成圖片，會先生成再下載
   */
  const downloadImage = useCallback(async (): Promise<void> => {
    let dataToDownload = imageData;

    // 如果還沒有圖片資料，先生成
    if (!dataToDownload) {
      dataToDownload = await generateImage();
    }

    if (!dataToDownload) {
      // 生成失敗，error 已經在 generateImage 中設置
      return;
    }

    try {
      // 檢查是否為 Blob URL
      const isBlobUrl = dataToDownload.src.startsWith("blob:");

      // 建立下載連結
      const link = document.createElement("a");
      link.href = dataToDownload.src;

      const date = new Date();
      const dateString = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
      const sanitizedName = sanitizeFilename(practiceName);
      link.download = `${sanitizedName}_${t("summary_image_filename_suffix")}_${dateString}.png`;

      // 觸發下載
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // 清理 Blob URL 以防止記憶體洩漏
      if (isBlobUrl) {
        // 延遲釋放，確保下載已開始
        setTimeout(() => {
          URL.revokeObjectURL(dataToDownload.src);
        }, 100);
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t("summary_image_error_download");
      setError(errorMessage);
    }
  }, [imageData, generateImage, practiceName, t]);

  /**
   * 重置狀態
   */
  const reset = useCallback((): void => {
    generationRef.current += 1;
    setIsGenerating(false);
    setError(null);
    setImageData(null);
  }, []);

  return {
    summaryCardRef,
    isGenerating,
    error,
    imageData,
    generateImage,
    downloadImage,
    reset,
  };
};
