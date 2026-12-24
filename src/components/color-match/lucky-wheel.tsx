"use client";

import { useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PALETTE_THEMES, type PaletteTheme } from "@/lib/color/palette-themes";
import { computeTagWeights } from "@/lib/color/mood-match";
import type { ColorSwatch } from "@/lib/color/harmony";

const SIZE = 240;
const CENTER = SIZE / 2;
const RADIUS = SIZE / 2 - 4;

function polar(angleDeg: number, r: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: CENTER + r * Math.sin(rad), y: CENTER - r * Math.cos(rad) };
}

function segmentPath(startDeg: number, endDeg: number) {
  const p0 = polar(startDeg, RADIUS);
  const p1 = polar(endDeg, RADIUS);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${CENTER} ${CENTER} L ${p0.x} ${p0.y} A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${p1.x} ${p1.y} Z`;
}

/** Cumulative [start, end) angles proportional to each weight, summing to 360°. */
function weightsToArcs(weights: number[]): { start: number; end: number }[] {
  const total = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;
  return weights.map((w) => {
    const start = cursor;
    const end = cursor + (w / total) * 360;
    cursor = end;
    return { start, end };
  });
}

function pickWeightedIndex(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

export function LuckyWheel({
  activity,
  mood,
  onLock,
}: {
  activity?: string;
  mood?: string;
  onLock: (palette: ColorSwatch[]) => void;
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<PaletteTheme | null>(null);
  const rotationBaseRef = useRef(0);

  // Mood-matching themes get bigger wedges — more likely to land, but every
  // theme stays reachable, so it's still a genuine spin, just a loaded one.
  const weights = useMemo(
    () => computeTagWeights(PALETTE_THEMES, `${activity ?? ""} ${mood ?? ""}`),
    [activity, mood],
  );
  const arcs = useMemo(() => weightsToArcs(weights), [weights]);
  const biased = weights.some((w) => w !== weights[0]);

  function handleSpin() {
    if (spinning) return;
    setResult(null);
    const index = pickWeightedIndex(weights);
    const segmentCenter = (arcs[index].start + arcs[index].end) / 2;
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
      {biased && (
        <p className="text-xs text-muted-foreground">
          已根據你填寫的活動與心情，讓更符合的配色主題在轉盤上佔比較大、更容易轉到。
        </p>
      )}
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
            const { start, end } = arcs[i];
            const mid = (start + end) / 2;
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
