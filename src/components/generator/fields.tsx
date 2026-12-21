"use client";

import { useId, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { normalizeHex } from "@/lib/icon/color";
import { rtl } from "@/i18n";
import { cn } from "@/lib/utils";

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="space-y-3.5 border-t border-border/70 px-4 py-5 first:border-t-0 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-heading text-xl leading-none font-bold tracking-wide">{title}</h3>
        {aside}
      </div>
      {children}
    </section>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  className,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const id = useId();
  const commit = (raw: string) => {
    const hex = normalizeHex(raw);
    if (hex && hex !== value) onChange(hex);
  };
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={`${id}-hex`} className="text-[13px] text-muted-foreground">
        {label}
      </Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label}: colour picker`}
          value={normalizeHex(value) ?? "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="size-8 shrink-0 cursor-pointer rounded-md border border-input bg-transparent p-0.5 [&::-moz-color-swatch]:rounded [&::-moz-color-swatch]:border-0 [&::-webkit-color-swatch]:rounded [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0"
        />
        {/* Remounted when the value changes elsewhere so the text always matches. */}
        <Input
          key={value}
          id={`${id}-hex`}
          dir="ltr"
          translate="no"
          defaultValue={value}
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          onBlur={(e) => {
            commit(e.target.value);
            // An unfinished value such as #12345 changes nothing, so show the colour that is in use.
            if (!normalizeHex(e.target.value)) e.target.value = value;
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(e.currentTarget.value);
          }}
          className="h-8 font-mono text-[13px] uppercase"
        />
      </div>
    </div>
  );
}

export function SliderField({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "%",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <Label htmlFor={id} className="text-[13px] text-muted-foreground">
          {label}
        </Label>
        <output dir="ltr" htmlFor={id} className="tabular text-[13px] font-medium">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="block h-5 w-full cursor-pointer accent-[var(--brand)]"
      />
    </div>
  );
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
  fit = false,
}: {
  label: string;
  value: T;
  options: { value: T; label: ReactNode; title?: string }[];
  onChange: (value: T) => void;
  className?: string;
  /** Size the control to its labels instead of filling the row. */
  fit?: boolean;
}) {
  return (
    <ToggleGroup
      type="single"
      dir={rtl() ? "rtl" : "ltr"}
      variant="outline"
      spacing={0}
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T);
      }}
      className={cn("items-stretch", fit ? "w-fit max-w-full" : "w-full", className)}
    >
      {options.map((option) => (
        <ToggleGroupItem
          key={option.value}
          value={option.value}
          title={option.title}
          className={cn(
            "data-[state=on]:bg-foreground data-[state=on]:text-background data-[state=on]:hover:bg-foreground data-[state=on]:hover:text-background",
            "h-auto min-h-8 min-w-0 py-1 text-center whitespace-normal",
            fit ? "shrink px-3!" : "flex-1",
          )}
        >
          {option.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
