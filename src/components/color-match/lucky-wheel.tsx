"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PALETTE_THEMES, type PaletteTheme } from "@/lib/color/palette-themes";
import type { ColorSwatch } from "@/lib/color/harmony";

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 4;
const SEGMENT_DEG = 360 / PALETTE_THEMES.length;

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + r * Math.sin(rad), y: CENTER - r * Math.cos(rad) };
}

function segmentPath(startDeg: number, endDeg: number) {
  const p0 = polar(startDeg, RADIUS);
  const p1 = polar(endDeg, RADIUS);
  return `M ${CENTER} ${CENTER} L ${p0.x} ${p0.y} A ${RADIUS} ${RADIUS} 0 0 1 ${p1.x} ${p1.y} Z`;
}

export function LuckyWheel({ onLock }: { onLock: (palette: ColorSwatch[]) => void }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<PaletteTheme | null>(null);
  const rotationBaseRef = useRef(0);

  function handleSpin() {
    if (spinning) return;
    setResult(null);
    const index = Math.floor(Math.random() * PALETTE_THEMES.length);
    const segmentCenter = index * SEGMENT_DEG + SEGMENT_DEG / 2;
    const extraSpins = 5 + Math.floor(Math.random() * 3);
    const currentFloor = rotationBaseRef.current - (rotationBaseRef.current % 360);
    const target = currentFloor + extraSpins * 360 + ((360 - segmentCenter) % 360);
    rotationBaseRef.current = target;
    setSpinning(true);
    setRotation(target);
    window.setTimeout(() => {
      setSpinning(false);
      setResult(PALETTE_THEMES[index]);
    }, 3600);
  }

  return (
    <div className="grid justify-items-center gap-4">
      <div className="relative" style={{ width: SIZE, height: SIZE }}>
        <div
          className="absolute left-1/2 top-0 z-10 -translate-x-1/2 -translate-y-1/2"
          style={{
            width: 0,
            height: 0,
            borderLeft: "10px solid transparent",
            borderRight: "10px solid transparent",
            borderTop: "16px solid var(--primary)",
          }}
        />
        <svg
          width={SIZE}
          height={SIZE}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: "transform 3.5s cubic-bezier(0.17, 0.67, 0.12, 0.99)",
          }}
        >
          {PALETTE_THEMES.map((theme, i) => {
            const start = i * SEGMENT_DEG;
            const end = start + SEGMENT_DEG;
            const mid = start + SEGMENT_DEG / 2;
            const labelPos = polar(0, RADIUS * 0.62);
            return (
              <g key={theme.id}>
                <path d={segmentPath(start, end)} fill={theme.colors[0].hex} stroke="#fff" strokeWidth={1.5} />
                <g transform={`rotate(${mid} ${CENTER} ${CENTER})`}>
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#1a1a1a"
                    style={{ paintOrder: "stroke", stroke: "#fff", strokeWidth: 2.5 }}
                  >
                    {theme.name}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>
      </div>

      <Button type="button" onClick={handleSpin} disabled={spinning}>
        {spinning ? "轉動中…" : "轉動轉盤"}
      </Button>

      {result && (
        <div className="grid w-full gap-2 rounded-lg border p-3">
          <p className="text-sm font-medium">抽中：{result.name}</p>
          <div className="flex flex-wrap gap-3">
            {result.colors.map((swatch) => (
              <div key={swatch.hex} className="flex flex-col items-center gap-1">
                <span className="h-10 w-10 rounded-full border" style={{ backgroundColor: swatch.hex }} />
                <span className="text-xs text-muted-foreground">{swatch.name}</span>
              </div>
            ))}
          </div>
          <Button type="button" size="sm" className="w-fit" onClick={() => onLock(result.colors)}>
            鎖定套用這組配色
          </Button>
        </div>
      )}
    </div>
  );
}
