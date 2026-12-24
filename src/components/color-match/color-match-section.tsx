"use client";

import { useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ColorSwatchPicker } from "./color-swatch-picker";
import { LuckyWheel } from "./lucky-wheel";
import type { ColorSwatch } from "@/lib/color/harmony";

export function ColorMatchSection({
  activity,
  mood,
  lockedPalette,
  onChange,
}: {
  activity?: string;
  mood?: string;
  lockedPalette: ColorSwatch[] | null;
  onChange: (palette: ColorSwatch[] | null) => void;
}) {
  const [open, setOpen] = useState(false);

  if (lockedPalette) {
    return (
      <div className="grid gap-2 rounded-lg border bg-muted/40 p-3">
        <p className="text-sm font-medium">已鎖定配色，生成建議時會優先套用這些顏色：</p>
        <div className="flex flex-wrap items-center gap-3">
          {lockedPalette.map((swatch) => (
            <div key={swatch.hex} className="flex flex-col items-center gap-1">
              <span className="h-8 w-8 rounded-full border" style={{ backgroundColor: swatch.hex }} />
              <span className="text-xs text-muted-foreground">{swatch.name}</span>
            </div>
          ))}
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(null)}>
            清除配色
          </Button>
        </div>
      </div>
    );
  }

  if (!open) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setOpen(true)}>
        🎨 配色建議（選用）
      </Button>
    );
  }

  return (
    <div className="grid gap-3 rounded-lg border p-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium">選一組想要的配色</p>
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
          收合
        </Button>
      </div>
      <Tabs defaultValue="cards">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="cards">色卡挑選</TabsTrigger>
          <TabsTrigger value="wheel">幸運轉盤</TabsTrigger>
        </TabsList>
        <TabsContent value="cards" className="pt-4">
          <ColorSwatchPicker
            onLock={(palette) => {
              onChange(palette);
              setOpen(false);
            }}
          />
        </TabsContent>
        <TabsContent value="wheel" className="pt-4">
          <LuckyWheel
            activity={activity}
            mood={mood}
            onLock={(palette) => {
              onChange(palette);
              setOpen(false);
            }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
