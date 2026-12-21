"use client";

import { useId, useRef, useState, type DragEvent } from "react";
import { ImageUp, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { rtl, t } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ACCEPTED_IMAGE_TYPES, sampleSvgFile } from "@/lib/icon/assets";
import { fontChoices, getFontChoice, resolveWeight } from "@/lib/icon/fonts";
import type { BackgroundMode, IconDesign, ShapeKind, SourceKind } from "@/lib/icon/types";
import { cn } from "@/lib/utils";
import { ColorField, Section, Segmented, SliderField } from "./fields";
import type { Generator } from "./use-generator";

const EMOJI = [
  "🔥", "⚡", "🚀", "⭐", "🌙", "🌈", "🍀", "🌵", "🍋", "🍕", "☕", "🎧",
  "🎨", "🎯", "🧩", "📚", "📷", "💡", "🔑", "🛒", "💬", "❤️", "🐱", "🦊",
  "🐝", "🐙", "🦉", "🏔️", "🌊", "🏠", "✂️", "🧪", "🎲", "🪴", "🧭", "🛠️",
];

const PRESETS: { name: string; swatch: string; patch: Partial<IconDesign> }[] = [
  {
    name: "Ember",
    swatch: "linear-gradient(160deg,#ff8a1f,#e5380b)",
    patch: { bgMode: "gradient", bgColor: "#ff8a1f", bgColor2: "#e5380b", gradientAngle: 160, textColor: "#ffffff", shape: "rounded", radius: 22 },
  },
  {
    name: "Ink",
    swatch: "#151a26",
    patch: { bgMode: "solid", bgColor: "#151a26", textColor: "#ffd23f", shape: "rounded", radius: 22 },
  },
  {
    name: "Lagoon",
    swatch: "linear-gradient(135deg,#19c3b1,#1667d9)",
    patch: { bgMode: "gradient", bgColor: "#19c3b1", bgColor2: "#1667d9", gradientAngle: 135, textColor: "#ffffff", shape: "circle" },
  },
  {
    name: "Paper",
    swatch: "#f4efe4",
    patch: { bgMode: "solid", bgColor: "#f4efe4", textColor: "#1f2a44", shape: "square" },
  },
  {
    name: "Orchid",
    swatch: "linear-gradient(200deg,#ff5fa2,#7a3cf0)",
    patch: { bgMode: "gradient", bgColor: "#ff5fa2", bgColor2: "#7a3cf0", gradientAngle: 200, textColor: "#ffffff", shape: "rounded", radius: 34 },
  },
  {
    name: "No background",
    swatch: "",
    patch: { bgMode: "transparent", textColor: "#e5380b", shape: "square" },
  },
];

function ImageSource({ gen }: { gen: Generator }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const { image, imageBusy, chooseImage, removeImage } = gen;
  const imageName = image?.isSample ? t("sample-bolt.svg") : image?.name;

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void chooseImage(file);
  };

  // The whole block takes a dropped file, also when an image is already loaded: without this the
  // browser would open the dropped file in the tab and the work would be gone.
  return (
    <div className="space-y-3" onDragOver={(e) => e.preventDefault()} onDrop={onDrop}>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_IMAGE_TYPES}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void chooseImage(file);
          e.target.value = "";
        }}
      />
      {image ? (
        <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={image.url} alt="" className="bg-checker size-12 shrink-0 rounded-md border object-contain" />
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium" translate="no" dir="auto" title={imageName}>
              {imageName}
            </div>
            <div className="text-xs text-muted-foreground" translate="no">
              {image.isSvg ? t("SVG, vector") : t("{width} × {height} px", { width: image.width, height: image.height })}
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={imageBusy}>
            Replace
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Remove image" onClick={removeImage}>
            <Trash2 />
          </Button>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors",
            dragging ? "border-brand bg-brand-soft/60" : "border-input",
          )}
        >
          {imageBusy ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : <ImageUp className="size-6 text-muted-foreground" />}
          <p className="text-sm">
            Drop an image here, or{" "}
            <button
              type="button"
              className="rounded-sm font-semibold text-brand-ink underline underline-offset-2"
              onClick={() => inputRef.current?.click()}
            >
              choose a file
            </button>
          </p>
          <p className="text-xs text-muted-foreground">PNG, JPEG, WebP or SVG. A square image of 512 px or more works best.</p>
          <Button variant="outline" size="sm" className="mt-1" onClick={() => void chooseImage(sampleSvgFile(), true)} disabled={imageBusy}>
            Try a sample
          </Button>
        </div>
      )}
      {image && !image.isSvg && Math.min(image.width, image.height) < 512 ? (
        <p className="text-xs text-muted-foreground">
          This image is smaller than 512 px, so the 512 px icon will be enlarged and may look soft.
        </p>
      ) : null}
    </div>
  );
}

function TextSource({ gen }: { gen: Generator }) {
  const id = useId();
  const { design, update } = gen;
  const font = getFontChoice(design.fontId);
  const weight = resolveWeight(design.fontId, design.fontWeight);
  return (
    <div className="space-y-3.5">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-text`} className="text-[13px] text-muted-foreground">
          Letters
        </Label>
        <Input
          id={`${id}-text`}
          dir="auto"
          translate="no"
          value={design.text}
          maxLength={6}
          placeholder="F"
          autoComplete="off"
          spellCheck={false}
          onChange={(e) => update({ text: e.target.value })}
          className="h-9 text-base"
        />
        <p className="text-xs text-muted-foreground">One or two characters stay readable in a browser tab.</p>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-font`} className="text-[13px] text-muted-foreground">
          Font
        </Label>
        <Select dir={rtl() ? "rtl" : "ltr"} value={font.id} onValueChange={(fontId) => update({ fontId })}>
          <SelectTrigger id={`${id}-font`} className="min-h-8 w-full py-1 text-start whitespace-normal data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {fontChoices.map((f) => (
              <SelectItem key={f.id} value={f.id}>
                {f.label}
                <span className="text-muted-foreground"> · {f.style}</span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {font.weights.length > 1 ? (
        <div className="space-y-1.5">
          <div className="text-[13px] text-muted-foreground">Weight</div>
          <Segmented
            label="Font weight"
            value={String(weight)}
            options={font.weights.map((w) => ({ value: String(w.value), label: w.label }))}
            onChange={(value) => update({ fontWeight: Number(value) })}
          />
        </div>
      ) : null}
      <ColorField label="Letter colour" value={design.textColor} onChange={(textColor) => update({ textColor })} />
    </div>
  );
}

function EmojiSource({ gen }: { gen: Generator }) {
  const id = useId();
  const { design, update } = gen;
  return (
    <div className="space-y-3.5">
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-emoji`} className="text-[13px] text-muted-foreground">
          Emoji
        </Label>
        <Input
          id={`${id}-emoji`}
          translate="no"
          value={design.emoji}
          maxLength={16}
          autoComplete="off"
          onChange={(e) => update({ emoji: e.target.value })}
          className="h-9 text-lg"
        />
        <p className="text-xs text-muted-foreground">Paste any emoji, or pick one below. The first one is used.</p>
      </div>
      <div className="grid grid-cols-9 gap-1" role="group" aria-label="Emoji suggestions">
        {EMOJI.map((emoji) => (
          <button
            key={emoji}
            type="button"
            aria-label={`Use ${emoji}`}
            aria-pressed={design.emoji === emoji}
            onClick={() => update({ emoji })}
            className={cn(
              "flex aspect-square items-center justify-center rounded-md text-lg transition-colors hover:bg-muted",
              design.emoji === emoji && "bg-brand-soft ring-1 ring-brand",
            )}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Controls({ gen }: { gen: Generator }) {
  const { design, update, reset } = gen;
  const offset = design.offsetX !== 0 || design.offsetY !== 0;

  return (
    <div className="rounded-xl border bg-card">
      <Section
        title="Source"
        aside={
          <Button variant="ghost" size="sm" onClick={reset} className="text-muted-foreground">
            <RotateCcw /> Start over
          </Button>
        }
      >
        <Tabs dir={rtl() ? "rtl" : "ltr"} value={design.source} onValueChange={(source) => update({ source: source as SourceKind })}>
          <TabsList className="min-h-8 w-full items-stretch group-data-horizontal/tabs:h-auto">
            <TabsTrigger value="text">Text</TabsTrigger>
            <TabsTrigger value="emoji">Emoji</TabsTrigger>
            <TabsTrigger value="image">Image</TabsTrigger>
          </TabsList>
          <TabsContent value="text" className="pt-3">
            <TextSource gen={gen} />
          </TabsContent>
          <TabsContent value="emoji" className="pt-3">
            <EmojiSource gen={gen} />
          </TabsContent>
          <TabsContent value="image" className="pt-3">
            <ImageSource gen={gen} />
          </TabsContent>
        </Tabs>
      </Section>

      <Section title="Background">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Colour presets">
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              title={preset.name}
              aria-label={`${preset.name} preset`}
              onClick={() => update(preset.patch)}
              className={cn("size-7 rounded-md border border-foreground/15 transition-transform hover:scale-110", !preset.swatch && "bg-checker")}
              style={preset.swatch ? { background: preset.swatch } : undefined}
            />
          ))}
        </div>
        <Segmented<BackgroundMode>
          label="Background type"
          value={design.bgMode}
          options={[
            { value: "solid", label: "Solid" },
            { value: "gradient", label: "Gradient" },
            { value: "transparent", label: "None" },
          ]}
          onChange={(bgMode) => update({ bgMode })}
        />
        {design.bgMode === "solid" ? (
          <ColorField label="Colour" value={design.bgColor} onChange={(bgColor) => update({ bgColor })} />
        ) : null}
        {design.bgMode === "gradient" ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <ColorField label="From" value={design.bgColor} onChange={(bgColor) => update({ bgColor })} />
              <ColorField label="To" value={design.bgColor2} onChange={(bgColor2) => update({ bgColor2 })} />
            </div>
            <SliderField label="Angle" value={design.gradientAngle} min={0} max={360} step={5} unit="°" onChange={(gradientAngle) => update({ gradientAngle })} />
          </>
        ) : null}
        {design.bgMode === "transparent" ? (
          <p className="text-xs text-muted-foreground">
            The icon sits directly on the tab. The iPhone and maskable icons cannot be transparent, so they get a white background.
          </p>
        ) : null}
      </Section>

      <Section title="Shape">
        <Segmented<ShapeKind>
          label="Shape"
          value={design.shape}
          options={[
            { value: "square", label: "Square" },
            { value: "rounded", label: "Rounded" },
            { value: "circle", label: "Circle" },
          ]}
          onChange={(shape) => update({ shape })}
        />
        {design.shape === "rounded" ? (
          <SliderField label="Corner radius" value={design.radius} min={0} max={50} onChange={(radius) => update({ radius })} />
        ) : null}
      </Section>

      <Section
        title="Size and position"
        aside={
          offset || design.scale !== 58 ? (
            <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => update({ scale: 58, offsetX: 0, offsetY: 0 })}>
              Reset
            </Button>
          ) : null
        }
      >
        <SliderField label="Size" value={design.scale} min={20} max={140} onChange={(scale) => update({ scale })} />
        <div className="grid grid-cols-2 gap-3">
          <SliderField label="Move right" value={design.offsetX} min={-40} max={40} onChange={(offsetX) => update({ offsetX })} />
          <SliderField label="Move down" value={design.offsetY} min={-40} max={40} onChange={(offsetY) => update({ offsetY })} />
        </div>
      </Section>

      <Section title="Border">
        <SliderField label="Width" value={design.borderWidth} min={0} max={12} step={0.5} onChange={(borderWidth) => update({ borderWidth })} />
        {design.borderWidth > 0 ? (
          <ColorField label="Border colour" value={design.borderColor} onChange={(borderColor) => update({ borderColor })} />
        ) : null}
      </Section>
    </div>
  );
}
