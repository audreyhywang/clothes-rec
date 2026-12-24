export const MOOD_TAGS = [
  "繽紛",
  "活潑",
  "甜美",
  "清爽",
  "清新",
  "沉穩",
  "知性",
  "簡約",
  "復古",
  "個性",
  "浪漫",
  "自然",
  "經典",
] as const;

export type MoodTag = (typeof MOOD_TAGS)[number];

const KEYWORD_MAP: Record<MoodTag, string[]> = {
  繽紛: ["繽紛", "色彩豐富", "彩色", "亮眼", "鮮豔", "搶眼", "多彩", "五彩"],
  活潑: ["活潑", "活力", "動感", "青春", "運動"],
  甜美: ["甜美", "可愛", "少女", "甜甜"],
  清爽: ["清爽", "乾淨俐落", "涼爽"],
  清新: ["清新", "脫俗", "舒服"],
  沉穩: ["沉穩", "沈穩", "穩重", "低調", "內斂", "安靜"],
  知性: ["知性", "優雅", "氣質", "典雅"],
  簡約: ["簡約", "極簡", "俐落", "簡單"],
  復古: ["復古", "懷舊", "文青", "古著"],
  個性: ["個性", "率性", "特別", "與眾不同", "酷"],
  浪漫: ["浪漫", "溫柔", "夢幻", "甜蜜"],
  自然: ["自然", "放鬆", "悠閒", "慵懶"],
  經典: ["經典", "正式", "商務", "端莊"],
};

/** Scans free-text activity/mood input for keywords matching any mood tag. */
export function detectMoodTags(text: string): MoodTag[] {
  if (!text.trim()) return [];
  return MOOD_TAGS.filter((tag) => KEYWORD_MAP[tag].some((kw) => text.includes(kw)));
}

/**
 * Weights each item by how many of its tags match the detected mood tags —
 * used to bias (not restrict) a random pick toward relevant options while
 * still keeping every option reachable. Falls back to equal weights when no
 * mood/activity text was given or nothing in it matched a known tag.
 */
export function computeTagWeights<T extends { tags: MoodTag[] }>(items: T[], text: string): number[] {
  const matched = detectMoodTags(text);
  if (matched.length === 0) return items.map(() => 1);
  return items.map((item) => 1 + item.tags.filter((t) => matched.includes(t)).length * 2.5);
}
