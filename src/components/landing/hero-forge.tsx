"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { prepareAssets } from "@/lib/icon/assets";
import { firstGrapheme } from "@/lib/icon/layout";
import { renderPreviews, type PreviewSet } from "@/lib/icon/package";
import { defaultDesign, type IconDesign } from "@/lib/icon/types";
import { cn } from "@/lib/utils";

const PALETTES = [
  { name: "Ember", from: "#ff8a1f", to: "#e5380b", ink: "#ffffff" },
  { name: "Ink", from: "#151a26", to: "#151a26", ink: "#ffd23f" },
  { name: "Lagoon", from: "#19c3b1", to: "#1667d9", ink: "#ffffff" },
  { name: "Orchid", from: "#ff5fa2", to: "#7a3cf0", ink: "#ffffff" },
  { name: "Moss", from: "#9bd14b", to: "#2f8f4e", ink: "#10230f" },
];

function isEmoji(value: string) {
  return /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20E3/u.test(firstGrapheme(value));
}

function designFor(value: string, palette: (typeof PALETTES)[number]): IconDesign {
  const emoji = isEmoji(value);
  return {
    ...defaultDesign,
    source: emoji ? "emoji" : "text",
    text: emoji ? defaultDesign.text : Array.from(value.trim()).slice(0, 3).join("") || "F",
    emoji: emoji ? firstGrapheme(value) : defaultDesign.emoji,
    bgMode: palette.from === palette.to ? "solid" : "gradient",
    bgColor: palette.from,
    bgColor2: palette.to,
    textColor: palette.ink,
    scale: emoji ? 66 : 58,
  };
}

/** The landing page's live demo: type something and watch the 16 px favicon being made. */
export function HeroForge() {
  const id = useId();
  const [value, setValue] = useState("F");
  const [paletteIndex, setPaletteIndex] = useState(0);
  const [previews, setPreviews] = useState<PreviewSet | null>(null);
  const palette = PALETTES[paletteIndex];

  useEffect(() => {
    let cancelled = false;
    const design = designFor(value, palette);
    prepareAssets(design, null)
      .then((assets) => {
        if (!cancelled) setPreviews(renderPreviews(design, assets));
      })
      .catch(() => {
        // The demo is decorative; the generator itself reports errors.
      });
    return () => {
      cancelled = true;
    };
  }, [value, palette]);

  const emoji = isEmoji(value);
  const query = new URLSearchParams(emoji ? { emoji: firstGrapheme(value) } : { text: Array.from(value.trim()).slice(0, 3).join("") || "F" });
  query.set("bg", palette.from.slice(1));
  query.set("ink", palette.ink.slice(1));
  if (palette.from !== palette.to) query.set("bg2", palette.to.slice(1));

  return (
    <div className="rounded-2xl border bg-card shadow-[0_24px_60px_-30px_rgb(20_26_40/0.45)]">
      {/* A browser window whose tab carries the icon being made. */}
      <div className="rounded-t-2xl bg-[#dee1e6] px-3 pt-3 text-[12px] text-[#202124] select-none dark:bg-[#202124] dark:text-[#e8eaed]" aria-hidden="true">
        <div className="flex items-end gap-1">
          <div className="flex h-8 w-48 max-w-[60%] items-center gap-2 rounded-t-lg bg-white px-2.5 dark:bg-[#35363a]">
            {previews ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews.tab16} srcSet={`${previews.tab16} 1x, ${previews.tab32} 2x`} alt="" width={16} height={16} className="size-4 shrink-0" />
            ) : (
              <span className="size-4 shrink-0 rounded-sm bg-black/15" />
            )}
            <span className="min-w-0 flex-1 truncate">Your site</span>
            <X className="size-3.5 shrink-0 opacity-60" />
          </div>
          <div className="flex h-8 min-w-0 flex-1 items-center gap-2 px-2.5 opacity-60">
            <span className="size-4 shrink-0 rounded-sm bg-current opacity-40" />
            <span className="truncate">New tab</span>
          </div>
          <Plus className="mb-2 size-4 shrink-0 opacity-60" />
        </div>
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[minmax(0,13.5rem)_minmax(0,1fr)] sm:p-6">
        <div>
          <div
            className="bg-checker relative aspect-square w-full overflow-hidden rounded-lg border"
            role="img"
            aria-label="Your favicon at 16 by 16 pixels, magnified so each pixel is visible"
          >
            {previews ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={previews.tab16} alt="" draggable={false} className="pixelated absolute inset-0 size-full" />
            ) : null}
            <div className="pixel-grid absolute inset-0" />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">16 × 16 pixels, magnified. That is the whole canvas.</p>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-value`} className="text-[13px] text-muted-foreground">
              Try your initials or an emoji
            </Label>
            <Input
              id={`${id}-value`}
              translate="no"
              dir="auto"
              value={value}
              maxLength={8}
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setValue(e.target.value)}
              className="h-10 text-lg"
            />
          </div>
          <div className="flex gap-2" role="group" aria-label="Colours">
            {PALETTES.map((p, i) => (
              <button
                key={p.name}
                type="button"
                aria-label={`${p.name} colours`}
                aria-pressed={i === paletteIndex}
                onClick={() => setPaletteIndex(i)}
                className={cn(
                  "size-8 rounded-md border border-foreground/15 transition-transform hover:scale-110",
                  i === paletteIndex && "ring-2 ring-foreground ring-offset-2 ring-offset-card",
                )}
                style={{ background: `linear-gradient(160deg, ${p.from}, ${p.to})` }}
              />
            ))}
          </div>
          <div className="flex items-end gap-4" aria-hidden="true">
            {previews
              ? [
                  { src: previews.tab16, size: 16 },
                  { src: previews.tab32, size: 32 },
                  { src: previews.icon48, size: 48 },
                  { src: previews.apple, size: 64, label: "180", className: "rounded-[23%]" },
                ].map((item) => (
                  <div key={item.label ?? item.size} className="flex flex-col items-center gap-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.src} alt="" width={item.size} height={item.size} className={item.className} />
                    <span className="tabular text-[11px] text-muted-foreground">{item.label ?? item.size}</span>
                  </div>
                ))
              : <div className="h-20" />}
          </div>
          <Button asChild size="lg" className="mt-auto h-auto min-h-11 w-full bg-brand px-3 py-2 text-center text-[15px] font-semibold whitespace-normal text-brand-foreground hover:bg-brand/85">
            <Link href={`/generator/?${query.toString()}`}>Finish this icon in the generator</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
