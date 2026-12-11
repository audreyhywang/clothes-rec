export interface ColorSwatch {
  name: string;
  hex: string;
}

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function hexToHsl(hex: string): Hsl {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max === min) return { h: 0, s: 0, l };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  switch (max) {
    case r:
      h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
      break;
    case g:
      h = ((b - r) / d + 2) * 60;
      break;
    default:
      h = ((r - g) / d + 4) * 60;
  }
  return { h, s, l };
}

function hslToHex({ h, s, l }: Hsl): string {
  const hue = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hue < 60) [r, g, b] = [c, x, 0];
  else if (hue < 120) [r, g, b] = [x, c, 0];
  else if (hue < 180) [r, g, b] = [0, c, x];
  else if (hue < 240) [r, g, b] = [0, x, c];
  else if (hue < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toByte = (v: number) =>
    Math.round((v + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function rotateHue(base: Hsl, degrees: number): Hsl {
  return { ...base, h: base.h + degrees };
}

function shiftLightness(base: Hsl, delta: number): Hsl {
  return { ...base, l: Math.min(0.92, Math.max(0.12, base.l + delta)) };
}

export const HARMONY_SCHEMES = {
  analogous: {
    label: "類比色",
    hint: "相鄰色調，柔和好穿、不容易出錯",
  },
  complementary: {
    label: "互補色",
    hint: "對比強烈，適合想要亮點、吸睛的穿搭",
  },
  triadic: {
    label: "三角配色",
    hint: "活潑撞色，適合想要有個性的造型",
  },
  monochromatic: {
    label: "單色漸層",
    hint: "同一色系深淺變化，氣質極簡",
  },
} as const;

export type HarmonyScheme = keyof typeof HARMONY_SCHEMES;

/**
 * Builds a small companion palette from a single base color using standard
 * hue-wheel color theory — deterministic math rather than an AI call, so
 * results are instant, free, and always color-theory-correct.
 */
export function generateHarmonyPalette(baseHex: string, scheme: HarmonyScheme): ColorSwatch[] {
  const base = hexToHsl(baseHex);
  const palette: Hsl[] = [base];

  switch (scheme) {
    case "analogous":
      palette.push(rotateHue(base, 30), rotateHue(base, -30));
      break;
    case "complementary":
      palette.push(rotateHue(base, 180), shiftLightness(rotateHue(base, 180), 0.18));
      break;
    case "triadic":
      palette.push(rotateHue(base, 120), rotateHue(base, 240));
      break;
    case "monochromatic":
      palette.push(shiftLightness(base, 0.22), shiftLightness(base, -0.22));
      break;
  }

  return palette.map((hsl, i) => ({
    name: i === 0 ? "主色" : `搭配色 ${i}`,
    hex: hslToHex(hsl),
  }));
}
