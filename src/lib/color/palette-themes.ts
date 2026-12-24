import type { ColorSwatch } from "./harmony";
import type { MoodTag } from "./mood-match";

export interface PaletteTheme {
  id: string;
  name: string;
  colors: ColorSwatch[];
  /** Used to bias the lucky wheel toward themes matching the user's activity/mood input. */
  tags: MoodTag[];
}

/** Curated preset palettes — each wheel segment lands on one of these. */
export const PALETTE_THEMES: PaletteTheme[] = [
  {
    id: "autumn-earth",
    name: "秋日大地色",
    colors: [
      { name: "焦糖棕", hex: "#8a5a3c" },
      { name: "卡其", hex: "#c3b091" },
      { name: "磚紅", hex: "#a84c32" },
      { name: "米白", hex: "#f0e9db" },
    ],
    tags: ["沉穩", "自然", "復古"],
  },
  {
    id: "crisp-blue-white",
    name: "清爽藍白",
    colors: [
      { name: "藏青", hex: "#1f2d4a" },
      { name: "淺藍", hex: "#a7c4d6" },
      { name: "純白", hex: "#fafafa" },
    ],
    tags: ["清爽", "清新", "經典"],
  },
  {
    id: "morandi-grey",
    name: "莫蘭迪灰",
    colors: [
      { name: "霧灰", hex: "#a8a79e" },
      { name: "灰藕粉", hex: "#c9b4ab" },
      { name: "淺卡其", hex: "#d6cdb8" },
      { name: "深灰", hex: "#5c5c57" },
    ],
    tags: ["沉穩", "知性", "簡約"],
  },
  {
    id: "mustard-vintage",
    name: "復古芥末黃",
    colors: [
      { name: "芥末黃", hex: "#c9a63d" },
      { name: "深褐", hex: "#5a3e2b" },
      { name: "米白", hex: "#f0e9db" },
    ],
    tags: ["復古", "個性"],
  },
  {
    id: "mint-breeze",
    name: "薄荷微風",
    colors: [
      { name: "薄荷綠", hex: "#a8d5c2" },
      { name: "純白", hex: "#fafafa" },
      { name: "淺灰", hex: "#cfcfc8" },
    ],
    tags: ["清新", "清爽", "自然"],
  },
  {
    id: "latte",
    name: "奶茶拿鐵",
    colors: [
      { name: "奶茶棕", hex: "#b08968" },
      { name: "牛奶白", hex: "#f3ead8" },
      { name: "深咖啡", hex: "#4a3528" },
    ],
    tags: ["沉穩", "浪漫", "自然"],
  },
  {
    id: "dark-academia",
    name: "暗夜學院",
    colors: [
      { name: "墨綠", hex: "#2f4a3c" },
      { name: "酒紅", hex: "#6e2c3a" },
      { name: "深棕", hex: "#4a3528" },
      { name: "米白", hex: "#f0e9db" },
    ],
    tags: ["沉穩", "知性", "復古", "個性"],
  },
  {
    id: "pastel-macaron",
    name: "粉彩馬卡龍",
    colors: [
      { name: "粉膚色", hex: "#e8b7a8" },
      { name: "薰衣草紫", hex: "#9d8bb0" },
      { name: "薄荷綠", hex: "#a8d5c2" },
    ],
    tags: ["繽紛", "甜美", "活潑", "浪漫"],
  },
  {
    id: "navy-classic",
    name: "深藍海軍風",
    colors: [
      { name: "藏青", hex: "#1f2d4a" },
      { name: "純白", hex: "#fafafa" },
      { name: "磚紅", hex: "#a84c32" },
    ],
    tags: ["經典", "清爽"],
  },
  {
    id: "monochrome",
    name: "黑白極簡",
    colors: [
      { name: "純黑", hex: "#1a1a1a" },
      { name: "中性灰", hex: "#9b9b93" },
      { name: "純白", hex: "#fafafa" },
    ],
    tags: ["簡約", "個性", "經典"],
  },
  {
    id: "coral-peach",
    name: "珊瑚蜜桃",
    colors: [
      { name: "珊瑚橘", hex: "#d97a5a" },
      { name: "蜜桃粉", hex: "#eec4b0" },
      { name: "米白", hex: "#f0e9db" },
    ],
    tags: ["繽紛", "活潑", "甜美"],
  },
  {
    id: "forest-green",
    name: "森林綠意",
    colors: [
      { name: "墨綠", hex: "#2f4a3c" },
      { name: "卡其", hex: "#c3b091" },
      { name: "深棕", hex: "#4a3528" },
    ],
    tags: ["自然", "沉穩"],
  },
];
