"use client";

import { useId, useState } from "react";
import { Download, FileArchive, Loader2 } from "lucide-react";
import { plural, rtl, t } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { downloadBytes, formatBytes, zipPackage, type FileGroup, type PackageFile, type ZipLayout } from "@/lib/icon/package";
import type { WebAppSettings } from "@/lib/icon/types";
import { ColorField } from "./fields";
import { notify, notifyError } from "./notifications";
import type { Generator, RenderState } from "./use-generator";

const GROUPS: FileGroup[] = ["Browser tab", "Phone home screen", "Installed web app", "Setup"];

function sizeLabel(file: PackageFile) {
  if (file.sizes.length === 0) return file.name.endsWith(".svg") ? "Vector" : "Text";
  if (file.sizes.length === 1) return `${file.sizes[0]} × ${file.sizes[0]}`;
  return file.sizes.join(", ");
}

export function useDownloads(gen: Generator) {
  const [busy, setBusy] = useState<ZipLayout | null>(null);
  const { getPackage, app } = gen;

  const downloadZip = async (layout: ZipLayout) => {
    setBusy(layout);
    try {
      const pkg = await getPackage();
      if (!pkg) return;
      const zip = zipPackage(pkg, layout, app);
      const name = layout === "next" ? "favicons-nextjs.zip" : "favicons.zip";
      downloadBytes(zip, name, "application/zip");
      notify("success", `Downloaded ${name}`);
    } catch (error) {
      notifyError(error, "The ZIP could not be created.");
    } finally {
      setBusy(null);
    }
  };

  const downloadFile = async (name: string) => {
    try {
      const pkg = await getPackage();
      const file = pkg?.files.find((f) => f.name === name);
      if (!file) return;
      downloadBytes(file.bytes, file.name, file.mime);
    } catch (error) {
      notifyError(error, "The file could not be created.");
    }
  };

  return { busy, downloadZip, downloadFile };
}

export function SiteSettings({ gen, renders }: { gen: Generator; renders: RenderState }) {
  const id = useId();
  const { app, updateApp } = gen;
  const { svg } = renders;
  return (
    <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
      <div className="grid gap-x-4 gap-y-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-name`} className="text-[13px] text-muted-foreground">
            Site name
          </Label>
          <Input id={`${id}-name`} translate="no" dir="auto" value={app.name} maxLength={60} onChange={(e) => updateApp({ name: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-short`} className="text-[13px] text-muted-foreground">
            Short name (under the home screen icon)
          </Label>
          <Input id={`${id}-short`} translate="no" dir="auto" value={app.shortName} maxLength={30} placeholder={app.name.trim() || t("My Site")} onChange={(e) => updateApp({ shortName: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-path`} className="text-[13px] text-muted-foreground">
            Folder the icons are served from
          </Label>
          <Input
            id={`${id}-path`}
            translate="no"
            dir="ltr"
            value={app.basePath}
            spellCheck={false}
            autoComplete="off"
            placeholder="/"
            onChange={(e) => updateApp({ basePath: e.target.value })}
            className="font-mono text-[13px]"
          />
        </div>
        <ColorField label="Theme colour (browser toolbar)" value={app.themeColor} onChange={(themeColor) => updateApp({ themeColor })} />
        <ColorField label="Splash screen background" value={app.backgroundColor} onChange={(backgroundColor) => updateApp({ backgroundColor })} />
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-display`} className="text-[13px] text-muted-foreground">
            When installed, open as
          </Label>
          <Select dir={rtl() ? "rtl" : "ltr"} value={app.display} onValueChange={(display) => updateApp({ display: display as WebAppSettings["display"] })}>
            <SelectTrigger id={`${id}-display`} className="min-h-8 w-full py-1 text-start whitespace-normal data-[size=default]:h-auto *:data-[slot=select-value]:line-clamp-none">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="standalone">Its own window (standalone)</SelectItem>
              <SelectItem value="minimal-ui">Window with back button (minimal-ui)</SelectItem>
              <SelectItem value="fullscreen">Full screen</SelectItem>
              <SelectItem value="browser">A normal browser tab</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex items-start gap-3 border-t border-border/70 pt-4">
        <Switch
          id={`${id}-svg`}
          checked={svg.available && app.includeSvg}
          disabled={!svg.available}
          onCheckedChange={(includeSvg) => updateApp({ includeSvg })}
          className="mt-0.5"
        />
        <div>
          <Label htmlFor={`${id}-svg`} className="text-sm font-medium">
            Include favicon.svg
          </Label>
          <p className="text-[13px] text-muted-foreground">
            {svg.available ? (svg.note ?? "A vector icon that stays sharp at any size. Modern browsers prefer it over favicon.ico.") : svg.reason}
          </p>
        </div>
      </div>
    </div>
  );
}

export function PackagePanel({ gen, downloads }: { gen: Generator; downloads: ReturnType<typeof useDownloads> }) {
  const { pkg, packageFresh } = gen;
  const { busy, downloadZip, downloadFile } = downloads;
  const total = pkg ? pkg.files.reduce((n, f) => n + f.bytes.length, 0) : 0;

  return (
    <div className="rounded-xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="min-w-0">
          <div className="font-medium">
            {pkg ? (
              <span translate="no">
                {plural(pkg.files.length, "{count} file, {size}", "{count} files, {size}", { size: formatBytes(total) })}
              </span>
            ) : "Generating files…"}
            {pkg && !packageFresh ? <span className="ms-2 text-sm font-normal text-muted-foreground">updating…</span> : null}
          </div>
          <p className="text-[13px] text-muted-foreground">Download everything, or any single file from the list.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            size="lg"
            className="bg-brand px-4 font-semibold text-brand-foreground hover:bg-brand/85"
            disabled={busy !== null}
            onClick={() => void downloadZip("standard")}
          >
            {busy === "standard" ? <Loader2 className="animate-spin" /> : <FileArchive />} Download ZIP
          </Button>
          <Button size="lg" variant="outline" disabled={busy !== null} onClick={() => void downloadZip("next")}>
            {busy === "next" ? <Loader2 className="animate-spin" /> : <FileArchive />} ZIP for Next.js
          </Button>
        </div>
      </div>

      {pkg ? (
        <div className="relative overflow-x-auto border-t border-border/70">
          <table className="w-full min-w-[34rem] text-sm">
            <caption className="sr-only">Generated files</caption>
            <thead className="text-start text-[13px] text-muted-foreground">
              <tr className="border-b border-border/70">
                <th scope="col" className="px-4 py-2 font-medium sm:px-5">File</th>
                <th scope="col" className="px-3 py-2 font-medium">Used for</th>
                <th scope="col" className="px-3 py-2 font-medium">Pixels</th>
                <th scope="col" className="px-3 py-2 text-end font-medium">Size</th>
                <th scope="col" className="w-12 px-3 py-2"><span className="sr-only">Download</span></th>
              </tr>
            </thead>
            {GROUPS.map((group) => {
              const files = pkg.files.filter((f) => f.group === group);
              if (files.length === 0) return null;
              return (
                <tbody key={group}>
                  <tr className="bg-muted/50">
                    <th scope="rowgroup" colSpan={5} className="px-4 py-1.5 text-start text-xs font-semibold tracking-wide text-muted-foreground sm:px-5">
                      {group}
                    </th>
                  </tr>
                  {files.map((file) => (
                    <tr key={file.name} className="border-b border-border/50 last:border-b-0">
                      <td className="px-4 py-2 font-mono text-[13px] sm:px-5"><bdi translate="no" dir="ltr">{file.name}</bdi></td>
                      <td translate="no" className="px-3 py-2 text-muted-foreground">{t(file.purpose)}</td>
                      <td className="tabular px-3 py-2 whitespace-nowrap text-muted-foreground"><bdi>{sizeLabel(file)}</bdi></td>
                      <td translate="no" className="tabular px-3 py-2 text-end whitespace-nowrap text-muted-foreground">{formatBytes(file.bytes.length)}</td>
                      <td className="px-3 py-1.5 text-right">
                        <Button variant="ghost" size="icon-sm" translate="no" aria-label={t(`Download ${file.name}`)} onClick={() => void downloadFile(file.name)}>
                          <Download />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              );
            })}
          </table>
        </div>
      ) : (
        <div className="flex items-center gap-2 border-t border-border/70 p-5 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Drawing your icons…
        </div>
      )}
    </div>
  );
}
