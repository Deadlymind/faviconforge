"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { Plus, X } from "lucide-react";
import { t } from "@/i18n";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { MASKABLE_SAFE_RADIUS } from "@/lib/icon/layout";
import type { PreviewSet } from "@/lib/icon/package";
import { cn } from "@/lib/utils";
import { Segmented } from "./fields";

export function IconImg({
  src,
  size,
  className,
  style,
  alt = "",
}: {
  src: string;
  size: number;
  className?: string;
  style?: CSSProperties;
  alt?: string;
}) {
  // Generated data URLs: next/image has nothing to optimise here.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} width={size} height={size} draggable={false} className={cn("shrink-0", className)} style={style} />;
}

/** The 16 px icon blown up so every pixel is visible. */
export function PixelInspector({ src, className, label }: { src: string; className?: string; label: string }) {
  return (
    <div className={cn("bg-checker relative aspect-square overflow-hidden rounded-lg border", className)} role="img" aria-label={label}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className="pixelated absolute inset-0 size-full" />
      <div className="pixel-grid absolute inset-0" />
    </div>
  );
}

/* ---------------------------------------------------------------- stage */

export function Stage({ previews }: { previews: PreviewSet }) {
  return (
    <div className="flex flex-wrap gap-5 rounded-xl border bg-card p-4 sm:p-5">
      <div className="bg-checker flex min-h-52 min-w-52 flex-1 items-center justify-center rounded-lg border p-6">
        <IconImg src={previews.master} size={160} alt="Your icon at large size" className="size-40" />
      </div>
      <figure className="w-44 shrink-0 space-y-2">
        <PixelInspector src={previews.tab16} label="The 16 pixel favicon, magnified" />
        <figcaption className="text-[13px] leading-snug text-muted-foreground">
          <span className="font-medium text-foreground">16 px, magnified.</span> Each square is one real pixel.
        </figcaption>
      </figure>
      <div className="flex min-w-48 flex-1 flex-col justify-between gap-5">
        <div>
          <div className="mb-2.5 text-[13px] text-muted-foreground">Actual size</div>
          <div className="flex items-end gap-5">
            {[
              { src: previews.tab16, size: 16 },
              { src: previews.tab32, size: 32 },
              { src: previews.icon48, size: 48 },
            ].map((item) => (
              <div key={item.size} className="flex flex-col items-center gap-1.5">
                <IconImg src={item.src} size={item.size} />
                <span className="tabular text-xs text-muted-foreground">{item.size}</span>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-2.5 text-[13px] text-muted-foreground">On a light and a dark tab</div>
          <div className="flex gap-3">
            <div className="flex size-12 items-center justify-center rounded-md bg-white ring-1 ring-black/10">
              <IconImg src={previews.tab32} size={32} />
            </div>
            <div className="flex size-12 items-center justify-center rounded-md bg-[#202124] ring-1 ring-white/15">
              <IconImg src={previews.tab32} size={32} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------- context mocks */

function Figure({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <figure className={cn("min-w-0 space-y-2", className)}>
      <figcaption className="text-[13px] font-medium text-muted-foreground">{title}</figcaption>
      {children}
    </figure>
  );
}

/** A favicon as a tab draws it: 16 CSS pixels, using the 32 px file on high-density screens. */
function TabIcon({ previews }: { previews: PreviewSet }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={previews.tab16} srcSet={`${previews.tab16} 1x, ${previews.tab32} 2x`} alt="" width={16} height={16} className="size-4 shrink-0" />
  );
}

function BrowserTab({ previews, name, dark }: { previews: PreviewSet; name: string; dark?: boolean }) {
  const c = dark
    ? { frame: "#202124", tab: "#35363a", text: "#e8eaed", dim: "#9aa0a6", field: "#202124", bar: "#35363a" }
    : { frame: "#dee1e6", tab: "#ffffff", text: "#202124", dim: "#5f6368", field: "#f1f3f4", bar: "#ffffff" };
  return (
    <div className="overflow-hidden rounded-lg border border-black/10 text-[12px] select-none" style={{ background: c.frame, color: c.text }} aria-hidden="true">
      <div className="flex items-end gap-1 px-2 pt-2">
        <div className="flex h-8 w-44 max-w-[62%] items-center gap-2 rounded-t-lg px-2.5" style={{ background: c.tab }}>
          <TabIcon previews={previews} />
          <span translate="no" dir="auto" className="min-w-0 flex-1 truncate">{name}</span>
          <X className="size-3.5 shrink-0" style={{ color: c.dim }} />
        </div>
        <div className="flex h-8 min-w-0 flex-1 items-center gap-2 px-2.5" style={{ color: c.dim }}>
          <span className="size-4 shrink-0 rounded-sm" style={{ background: c.dim, opacity: 0.45 }} />
          <span className="truncate">New tab</span>
        </div>
        <Plus className="mb-2 size-4 shrink-0" style={{ color: c.dim }} />
      </div>
      <div className="px-2 py-1.5" style={{ background: c.bar }}>
        <div dir="ltr" translate="no" className="truncate rounded-full px-3 py-1" style={{ background: c.field, color: c.dim }}>
          example.com
        </div>
      </div>
    </div>
  );
}

function BookmarkBar({ previews, name }: { previews: PreviewSet; name: string }) {
  const others = ["Docs", "Calendar", "News"];
  return (
    <div className="flex items-center gap-4 overflow-x-auto rounded-lg border border-black/10 bg-white px-3 py-2 text-[12px] text-[#3c4043] select-none" aria-hidden="true">
      <span className="flex min-w-0 max-w-[50%] shrink-0 items-center gap-1.5">
        <TabIcon previews={previews} />
        <span translate="no" dir="auto" className="truncate">{name}</span>
      </span>
      {others.map((label, i) => (
        <span key={label} className="flex shrink-0 items-center gap-1.5">
          <span className="size-4 rounded-[4px]" style={{ background: ["#c5cad3", "#aab1bd", "#d5d9e0"][i] }} />
          <span translate="no">{t(label)}</span>
        </span>
      ))}
    </div>
  );
}

function SearchResult({ previews, name }: { previews: PreviewSet; name: string }) {
  return (
    <div className="rounded-lg border border-black/10 bg-white p-3.5 select-none" aria-hidden="true">
      <div className="flex items-center gap-2.5">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[#f1f3f4] ring-1 ring-black/5">
          <IconImg src={previews.icon48} size={18} className="rounded-[3px]" />
        </span>
        <span className="min-w-0 leading-tight">
          <span translate="no" dir="auto" className="block truncate text-[13px] text-[#202124]">{name}</span>
          <span translate="no" dir="ltr" className="block truncate text-[11px] text-[#4d5156]">https://example.com</span>
        </span>
      </div>
      <div translate="no" className="mt-1.5 truncate text-[17px] text-[#1a0dab]">
        <bdi>{name}</bdi>{t(": everything in one place")}
      </div>
      <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[#4d5156]">
        This is how your icon appears next to your pages in search results, at about 18 pixels wide.
      </p>
    </div>
  );
}

function HomeScreenTile({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="flex w-16 flex-col items-center gap-1">
      {children}
      <span translate="no" dir="auto" className="w-full truncate text-center text-[10px] font-medium text-white drop-shadow-sm">{label}</span>
    </div>
  );
}

function IosHome({ previews, name }: { previews: PreviewSet; name: string }) {
  return (
    <div
      className="flex h-full min-h-32 items-center justify-center gap-3 rounded-lg border border-black/10 p-4 select-none"
      style={{ background: "linear-gradient(150deg,#31457a 0%,#5b4a8f 55%,#b56a8a 100%)" }}
      aria-hidden="true"
    >
      <HomeScreenTile label={t("Notes")}>
        <span className="size-[52px] rounded-[23%] bg-white/30" />
      </HomeScreenTile>
      <HomeScreenTile label={name}>
        <IconImg src={previews.apple} size={52} className="rounded-[23%] shadow-md" />
      </HomeScreenTile>
      <HomeScreenTile label={t("Maps")}>
        <span className="size-[52px] rounded-[23%] bg-white/30" />
      </HomeScreenTile>
    </div>
  );
}

type Mask = "circle" | "squircle" | "rounded";
const MASK_RADIUS: Record<Mask, string> = { circle: "50%", squircle: "32%", rounded: "18%" };

function AndroidLauncher({ previews, name }: { previews: PreviewSet; name: string }) {
  const id = useId();
  const [mask, setMask] = useState<Mask>("circle");
  const [safeZone, setSafeZone] = useState(true);
  const safe = `${MASKABLE_SAFE_RADIUS * 2 * 100}%`;
  return (
    <div className="space-y-2.5">
      <div
        className="flex items-center justify-center gap-6 rounded-lg border border-black/10 p-4 select-none"
        style={{ background: "linear-gradient(160deg,#12332e 0%,#1d5a4c 60%,#7fae6a 100%)" }}
      >
        <div className="flex flex-col items-center gap-1.5">
          <div className="relative size-24 overflow-hidden rounded-md ring-1 ring-white/25" role="img" aria-label="The full maskable image with its safe zone">
            <IconImg src={previews.maskable} size={96} className="size-full" />
            {safeZone ? (
              <span
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-white mix-blend-difference"
                style={{ width: safe, height: safe }}
              />
            ) : null}
          </div>
          <span className="text-[10px] font-medium text-white/90">Full image</span>
        </div>
        <HomeScreenTile label={name}>
          <span className="relative block size-14 overflow-hidden shadow-md" style={{ borderRadius: MASK_RADIUS[mask] }}>
            <IconImg src={previews.maskable} size={56} className="size-full" />
          </span>
        </HomeScreenTile>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <Segmented<Mask>
          label="Launcher mask shape"
          value={mask}
          fit
          options={[
            { value: "circle", label: "Circle" },
            { value: "squircle", label: "Squircle" },
            { value: "rounded", label: "Rounded" },
          ]}
          onChange={setMask}
        />
        <div className="flex items-center gap-2">
          <Switch id={`${id}-safe`} checked={safeZone} onCheckedChange={setSafeZone} />
          <Label htmlFor={`${id}-safe`} className="text-[13px]">
            Show safe zone
          </Label>
        </div>
      </div>
    </div>
  );
}

export function ContextPreviews({ previews, name }: { previews: PreviewSet; name: string }) {
  const siteName = name.trim() || t("My Site");
  return (
    <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">
      <Figure title="Browser tab, light">
        <BrowserTab previews={previews} name={siteName} />
      </Figure>
      <Figure title="Browser tab, dark">
        <BrowserTab previews={previews} name={siteName} dark />
      </Figure>
      <Figure title="Bookmark bar">
        <BookmarkBar previews={previews} name={siteName} />
      </Figure>
      <Figure title="Search result">
        <SearchResult previews={previews} name={siteName} />
      </Figure>
      <Figure title="iPhone home screen">
        <IosHome previews={previews} name={siteName} />
      </Figure>
      <Figure title="Android launcher (maskable icon)">
        <AndroidLauncher previews={previews} name={siteName} />
      </Figure>
    </div>
  );
}
