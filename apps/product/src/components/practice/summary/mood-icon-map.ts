import type { MoodType } from "@daodao/api";
import { FineSvg, FrustratedSvg, HappySvg, HopelessSvg, NeutralSvg } from "@daodao/assets";
import type { ComponentType } from "react";

/**
 * 心情類型對應的 SVG 組件
 */
export const MoodIconMap: Partial<Record<MoodType, ComponentType<{ className?: string }>>> = {
  give_up: HopelessSvg,
  frustrated: FrustratedSvg,
  neutral: NeutralSvg,
  good: FineSvg,
  happy: HappySvg,
};
