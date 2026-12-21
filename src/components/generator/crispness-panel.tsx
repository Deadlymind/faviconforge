"use client";

import { useId } from "react";
import { ArrowRight, CircleCheck, Info, TriangleAlert } from "lucide-react";
import { t } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { SmallFix } from "@/lib/icon/analyze";
import { Segmented } from "./fields";
import { PixelInspector } from "./previews";
import type { Generator, RenderState } from "./use-generator";

const FIX_LABEL: Record<SmallFix, string> = {
  firstLetter: "Use the first letter",
  noPadding: "Remove the padding",
  noBorder: "Drop the border",
  bolder: "Use the heaviest weight",
};

const OPTION_LABEL: Record<SmallFix, { label: string; hint: string }> = {
  firstLetter: { label: "First letter only", hint: "Keeps one character instead of the whole text" },
  bolder: { label: "Heaviest weight", hint: "Thicker strokes survive being shrunk" },
  noPadding: { label: "No padding", hint: "The mark grows to fill the tile and is re-centred" },
  noBorder: { label: "No border", hint: "Leaves every pixel for the mark" },
};

export function CrispnessPanel({ gen, renders }: { gen: Generator; renders: RenderState }) {
  const id = useId();
  const { design, app, applyFixes, updateSmall, updateApp } = gen;
  const { crispness, previews, proposed16, svg } = renders;
  const small = design.small;
  const options: SmallFix[] = design.source === "text" ? ["firstLetter", "bolder", "noPadding", "noBorder"] : ["noPadding", "noBorder"];
  const compare = small.enabled ? previews.simple16 : proposed16;

  const toggle = (on: boolean) => {
    if (!on) {
      updateSmall({ enabled: false });
      return;
    }
    const anyOn = options.some((o) => small[o]);
    if (anyOn) updateSmall({ enabled: true });
    else applyFixes(crispness.suggested.length > 0 ? crispness.suggested : ["noPadding"]);
  };

  return (
    <div className="rounded-xl border bg-card">
      <div className="grid gap-5 p-4 sm:p-5 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-start gap-3">
          <figure className="space-y-1.5">
            <PixelInspector src={previews.plain16} label="16 pixel icon as designed, magnified" className="w-28" />
            <figcaption className="text-center text-xs text-muted-foreground">As designed</figcaption>
          </figure>
          {compare ? (
            <>
              <ArrowRight className="mt-12 size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden="true" />
              <figure className="space-y-1.5">
                <PixelInspector src={compare} label="Simplified 16 pixel icon, magnified" className="w-28" />
                <figcaption className="text-center text-xs text-muted-foreground">
                  {small.enabled ? "Simplified, in use" : "Simplified, suggested"}
                </figcaption>
              </figure>
            </>
          ) : null}
        </div>

        <div className="min-w-0 space-y-3">
          <div className="flex items-center gap-2" role="status">
            {crispness.readable ? (
              <CircleCheck className="size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <TriangleAlert className="size-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            )}
            <span className="font-medium">
              {crispness.readable
                ? small.enabled
                  ? "The simplified icon reads well at 16 px"
                  : "Reads well at 16 px"
                : "Hard to read at 16 px"}
            </span>
          </div>

          {crispness.issues.length > 0 ? (
            <ul className="space-y-2.5">
              {crispness.issues.map((issue) => (
                <li key={issue.id} className="rounded-lg border bg-muted/40 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                    <div className="min-w-0 flex-1 basis-56">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        {issue.severity === "tip" ? <Info className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" /> : null}
                        <span translate="no">{t(issue.title)}</span>
                      </div>
                      <p translate="no" className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{t(issue.detail)}</p>
                    </div>
                    {issue.fix ? (
                      <Button size="sm" variant="outline" onClick={() => applyFixes([issue.fix!])}>
                        {FIX_LABEL[issue.fix]}
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p translate="no" className="text-sm text-muted-foreground">
              {t("The mark is {width} × {height} px of the 16 px tile, with enough contrast to stand out.", {
                width: crispness.inkWidth,
                height: crispness.inkHeight,
              })}
            </p>
          )}

          {!small.enabled && crispness.suggested.length > 1 ? (
            <Button size="sm" translate="no" className="h-auto min-h-7 max-w-full bg-brand py-1 font-semibold whitespace-normal text-brand-foreground hover:bg-brand/85" onClick={() => applyFixes(crispness.suggested)}>
              {t(`Apply all ${crispness.suggested.length} fixes to the small icon`)}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-3.5 border-t border-border/70 p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Switch id={`${id}-small`} checked={small.enabled} onCheckedChange={toggle} className="mt-0.5" />
          <div>
            <Label htmlFor={`${id}-small`} className="text-sm font-medium">
              Use a simplified design for small sizes
            </Label>
            <p className="text-[13px] text-muted-foreground">
              Larger icons keep your full design. Only the smallest files, and the matching images inside favicon.ico, change.
            </p>
          </div>
        </div>

        {small.enabled ? (
          <div className="space-y-3.5 ps-11">
            <div className="grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
              {options.map((option) => (
                <div key={option} className="flex items-start gap-2.5">
                  <Switch
                    id={`${id}-${option}`}
                    size="sm"
                    checked={small[option]}
                    onCheckedChange={(checked) => updateSmall({ [option]: checked })}
                    className="mt-0.5"
                  />
                  <div>
                    <Label htmlFor={`${id}-${option}`} className="text-[13px] font-medium">
                      {OPTION_LABEL[option].label}
                    </Label>
                    <p className="text-xs text-muted-foreground">{OPTION_LABEL[option].hint}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[13px] text-muted-foreground">Apply to</span>
              <Segmented<"16" | "32">
                label="Sizes that use the simplified design"
                value={String(small.upTo) as "16" | "32"}
                fit
                options={[
                  { value: "16", label: "16 px" },
                  { value: "32", label: "16 and 32 px" },
                ]}
                onChange={(value) => updateSmall({ upTo: value === "32" ? 32 : 16 })}
              />
            </div>
            {svg.available && app.includeSvg ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                <p className="min-w-0 flex-1 basis-64 text-[13px] leading-snug">
                  Browsers that support SVG favicons use favicon.svg at every size, so they skip the simplified icon. Leave the SVG out if the small version matters more.
                </p>
                <Button size="sm" variant="outline" onClick={() => updateApp({ includeSvg: false })}>
                  Leave out favicon.svg
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
