"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { BASE_SWATCHES } from "@/lib/color/base-swatches";
import { generateHarmonyPalette, HARMONY_SCHEMES, type HarmonyScheme, type ColorSwatch } from "@/lib/color/harmony";

export function ColorSwatchPicker({ onLock }: { onLock: (palette: ColorSwatch[]) => void }) {
  const [baseHex, setBaseHex] = useState<string | null>(null);
  const [scheme, setScheme] = useState<HarmonyScheme>("analogous");

  const palette = useMemo(
    () => (baseHex ? generateHarmonyPalette(baseHex, scheme) : null),
    [baseHex, scheme],
  );

  return (
    <div className="grid gap-4">
      <div>
        <p className="mb-2 text-sm font-medium">1. 選一個主色</p>
        <div className="flex flex-wrap gap-2">
          {BASE_SWATCHES.map((swatch) => (
            <button
              key={swatch.hex}
              type="button"
              title={swatch.name}
              onClick={() => setBaseHex(swatch.hex)}
              className={`h-9 w-9 rounded-full border-2 transition-transform ${
                baseHex === swatch.hex ? "scale-110 border-primary" : "border-transparent hover:scale-105"
              }`}
              style={{ backgroundColor: swatch.hex }}
            />
          ))}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">2. 選配色方式</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(Object.keys(HARMONY_SCHEMES) as HarmonyScheme[]).map((key) => (
            <Button
              key={key}
              type="button"
              size="sm"
              variant={scheme === key ? "default" : "outline"}
              onClick={() => setScheme(key)}
            >
              {HARMONY_SCHEMES[key].label}
            </Button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">{HARMONY_SCHEMES[scheme].hint}</p>
      </div>

      {palette && (
        <div className="grid gap-2 rounded-lg border p-3">
          <div className="flex flex-wrap gap-3">
            {palette.map((swatch) => (
              <div key={swatch.hex} className="flex flex-col items-center gap-1">
                <span
                  className="h-10 w-10 rounded-full border"
                  style={{ backgroundColor: swatch.hex }}
                />
                <span className="text-xs text-muted-foreground">{swatch.name}</span>
              </div>
            ))}
          </div>
          <Button type="button" size="sm" className="w-fit" onClick={() => onLock(palette)}>
            鎖定套用這組配色
          </Button>
        </div>
      )}
    </div>
  );
}
