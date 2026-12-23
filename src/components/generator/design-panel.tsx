"use client";
import { type ReactNode, useMemo, useState } from "react";
import { Drawn } from "@/components/places/drawn";
import { useSay } from "@/lib/hooks";
import { partnerOf } from "@/lib/icon/color";
import { fontCovers } from "@/lib/icon/fonts";
import { graphemes } from "@/lib/icon/letters";
import { markPaths, siteNames } from "@/lib/icon/marks";
import { nightIsGiven, nightOf } from "@/lib/icon/night";
import { presets, wears, withPreset } from "@/lib/icon/presets";
import { markFont } from "@/lib/icon/render";
import { makeSheet } from "@/lib/icon/sheet";
import type { BackgroundMode, IconDesign, MarkShape, ShapeKind, SiteMark, SmallVariant } from "@/lib/icon/types";
import { limits } from "@/lib/icon/work";
import { useDesk } from "./desk-context";
import { Choices, ColourField, Slider, Toggle } from "./fields";
import { Source } from "./source";

/** A part of the design that folds away. Closed, it still says how it is set. */
function Part({ title, state, open: first = false, children }: { title: string; state?: string; open?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(first);
  return (
    <details className="part" open={open} onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <h2>{title}</h2>
        {state && !open ? <span className="part-state">{state}</span> : null}
      </summary>
      <div className="part-body">{children}</div>
    </details>
  );
}

const grounds: readonly { value: BackgroundMode; label: string }[] = [
  { value: "solid", label: "Solid" },
  { value: "gradient", label: "Gradient" },
  { value: "transparent", label: "None" },
];
const shapes: readonly { value: ShapeKind; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "circle", label: "Circle" },
];
const markShapes: readonly { value: MarkShape; label: string }[] = [
  { value: "corner", label: "Corner" },
  { value: "bar", label: "Bar" },
  { value: "dot", label: "Dot" },
];

/** Another kind of background. A gradient from one colour to the same one would look like nothing had happened. */
const grounded = (bgMode: BackgroundMode, { bgColor, bgColor2 }: { bgColor: string; bgColor2: string }) => ({ bgMode, ...(bgMode === "gradient" && bgColor === bgColor2 ? { bgColor2: partnerOf(bgColor) } : {}) });

function Colours() {
  const { work, change } = useDesk();
  const { design } = work;
  const { source, bgMode, bgColor, bgColor2, textColor, gradientAngle, tint } = design;
  return (
    <Part title="Colours" open>
      <fieldset className="swatches">
        <legend className="unseen">Colour presets</legend>
        {presets.map((preset) => (
          <button
            key={preset.name}
            type="button"
            title={preset.name}
            aria-label={preset.name}
            aria-pressed={wears(design, preset)}
            style={{ background: preset.light.bgMode === "gradient" ? `linear-gradient(${preset.light.bgColor}, ${preset.light.bgColor2})` : preset.light.bgMode === "solid" ? preset.light.bgColor : undefined, color: preset.light.textColor }}
            onClick={() => change((now) => withPreset(now, preset))}
          />
        ))}
      </fieldset>
      {source === "image" ? <Toggle label="Paint the picture in one colour" checked={tint} onChange={(on) => change({ tint: on })} /> : null}
      {source === "text" || (source === "image" && tint) ? <ColourField label={source === "text" ? "Letter colour" : "Colour of the picture"} value={textColor} onChange={(value) => change({ textColor: value }, "text-colour")} /> : null}
      <Choices label="Background" value={bgMode} options={grounds} onChange={(value) => change((now) => grounded(value, now))} />
      {bgMode === "solid" ? <ColourField label="Background colour" value={bgColor} onChange={(value) => change({ bgColor: value }, "ground")} /> : null}
      {bgMode === "gradient" ? (
        <>
          <div className="two">
            <ColourField label="From" value={bgColor} onChange={(value) => change({ bgColor: value }, "ground")} />
            <ColourField label="To" value={bgColor2} onChange={(value) => change({ bgColor2: value }, "ground-2")} />
          </div>
          <Slider label="Angle" value={gradientAngle} range={limits.gradientAngle} step={5} unit="°" onChange={(value) => change({ gradientAngle: value }, "angle")} />
        </>
      ) : null}
    </Part>
  );
}

function Shape() {
  const { work, change } = useDesk();
  const { shape, radius, scale, offsetX, offsetY, borderWidth, borderColor } = work.design;
  return (
    <Part title="Shape and size" open>
      <Choices label="Shape" unseen value={shape} options={shapes} onChange={(value) => change({ shape: value })} />
      {shape === "rounded" ? <Slider label="Corner radius" value={radius} range={limits.radius} onChange={(value) => change({ radius: value }, "radius")} /> : null}
      <Slider label="Size of the mark" value={scale} range={limits.scale} onChange={(value) => change({ scale: value }, "scale")} />
      <Slider label="Move right" value={offsetX} range={limits.offsetX} step={0.5} onChange={(value) => change({ offsetX: value }, "offset-x")} />
      <Slider label="Move down" value={offsetY} range={limits.offsetY} step={0.5} onChange={(value) => change({ offsetY: value }, "offset-y")} />
      <Slider label="Border" value={borderWidth} range={limits.borderWidth} step={0.5} onChange={(value) => change({ borderWidth: value }, "border")} />
      {borderWidth > 0 ? <ColourField label="Border colour" value={borderColor} onChange={(value) => change({ borderColor: value }, "border-colour")} /> : null}
    </Part>
  );
}

function SmallSizes() {
  const { work, change } = useDesk();
  const { source, snap, small } = work.design;
  const letters = source === "text";
  const set = (next: Partial<SmallVariant>) => change((now) => ({ small: { ...now.small, ...next } }));
  const wants: readonly { key: "firstLetter" | "noPadding" | "noBorder" | "bolder"; title: string; hint: string; letters?: boolean }[] = [
    { key: "firstLetter", title: "First letter only", hint: "Keeps one character instead of the whole text", letters: true },
    { key: "bolder", title: "Heaviest weight", hint: "Thicker strokes survive being shrunk", letters: true },
    { key: "noPadding", title: "No padding", hint: "Leaves every pixel for the mark" },
    { key: "noBorder", title: "No border", hint: "Small icons are cleaner without it" },
  ];
  return (
    <Part title="Small sizes" state={small.enabled ? "Simplified, in use" : snap ? "On the grid" : "As designed"}>
      <Toggle label="Line up with the pixel grid" checked={snap} onChange={(on) => change({ snap: on })} hint="At 16 and 32 px the mark moves by less than a pixel, so that its edges are sharp." />
      <Toggle label="Ship a simpler small size" checked={small.enabled} onChange={(on) => set({ enabled: on, ...(on && ![small.firstLetter, small.noPadding, small.noBorder, small.bolder].some(Boolean) ? { noPadding: true } : {}) })} hint="Larger icons keep your full design." />
      {small.enabled ? (
        <>
          {wants
            .filter((want) => letters || !want.letters)
            .map(({ key, title, hint }) => (
              <Toggle key={key} label={title} hint={hint} checked={small[key]} onChange={(on) => set({ [key]: on })} />
            ))}
          <Choices
            label="Apply to"
            value={small.upTo}
            options={[
              { value: 16, label: "16 px" },
              { value: 32, label: "16 and 32 px" },
            ]}
            onChange={(value) => set({ upTo: value })}
          />
        </>
      ) : null}
    </Part>
  );
}

function Night() {
  const { work, history, change, show, support } = useDesk();
  const { dark, source } = work.design;
  const live = dark.enabled && support.available;
  const set = (next: Partial<IconDesign["dark"]>, label?: string) => change((now) => ({ dark: { ...now.dark, ...next } }), label);
  const enable = (on: boolean) => {
    history.set((now) => ({
      ...now,
      design: { ...now.design, dark: { ...now.design.dark, ...(on && nightIsGiven(now.design) ? nightOf(now.design) : {}), enabled: on } },
      // Without this file nobody would see it.
      app: on ? { ...now.app, includeSvg: true } : now.app,
    }));
    if (on) show("large");
  };
  const painted = source === "text" || (source === "image" && dark.tint);
  return (
    <Part title="Dark version" state={live ? "On" : "Off"}>
      <Toggle
        label="Other colours in dark themes"
        checked={live}
        disabled={Boolean(support.reason)}
        onChange={enable}
        hint={
          support.reason ? (
            <>
              <span>Only favicon.svg can change with the theme.</span> <span>{support.reason}</span>
            </>
          ) : (
            "They go into favicon.svg. PNG and ICO files have one look for everybody."
          )
        }
      />
      {live ? (
        <>
          <Choices label="Background" value={dark.bgMode} options={grounds} onChange={(value) => set(grounded(value, dark))} />
          {dark.bgMode === "transparent" ? null : <ColourField label={dark.bgMode === "gradient" ? "From" : "Background colour"} value={dark.bgColor} onChange={(value) => set({ bgColor: value }, "night-ground")} />}
          {dark.bgMode === "gradient" ? <ColourField label="To" value={dark.bgColor2} onChange={(value) => set({ bgColor2: value }, "night-ground-2")} /> : null}
          {source === "image" ? <Toggle label="Paint the picture in one colour" checked={dark.tint} onChange={(on) => set({ tint: on })} /> : null}
          {painted ? <ColourField label={source === "text" ? "Letter colour" : "Colour of the picture"} value={dark.textColor} onChange={(value) => set({ textColor: value }, "night-ink")} /> : null}
          <button type="button" className="btn small" onClick={() => change((now) => ({ dark: { ...now.dark, ...nightOf(now) } }))}>
            Make them from the light colours
          </button>
        </>
      ) : null}
    </Part>
  );
}

function TestSites() {
  const { work, change, drawing } = useDesk();
  const say = useSay();
  const { marks } = work.design;
  const set = (id: SiteMark["id"], next: Partial<SiteMark>, label?: string) => change((now) => ({ marks: { ...now.marks, sites: now.marks.sites.map((site) => (site.id === id ? { ...site, ...next } : site)) } }), label);
  const shown = drawing?.look.design.marks.enabled ? drawing : null;
  const font = shown?.assets.fonts.get(markFont);
  const sheets = useMemo(() => (shown ? shown.look.design.marks.sites.map((site) => ({ site, sheet: makeSheet(shown.look, shown.assets, site) })) : []), [shown]);
  return (
    <Part title="Test sites" state={marks.enabled ? "On" : "Off"}>
      <Toggle label="Put a badge on the icons of test sites" checked={marks.enabled} onChange={(on) => change((now) => ({ marks: { ...now.marks, enabled: on } }))} hint="The package gets extra sets for staging and for your own computer, so that you never mix up the tabs." />
      {marks.enabled ? (
        <>
          <Choices label="Badge" value={marks.shape} options={markShapes} onChange={(value) => change((now) => ({ marks: { ...now.marks, shape: value } }))} />
          {marks.sites.map((site) => {
            const sheet = sheets.find((entry) => entry.site.id === site.id)?.sheet;
            const title = siteNames[site.id];
            return (
              <div key={site.id} className="site">
                <Toggle label={title} checked={site.on} onChange={(on) => set(site.id, { on })} />
                {site.on ? (
                  <div className="site-row">
                    {sheet ? (
                      <>
                        <Drawn sheet={sheet} purpose="tab" size={48} shown={48} label={say("The {site} icon", { site: say(title) })} />
                        <Drawn sheet={sheet} purpose="tab" size={16} className="crisp" />
                      </>
                    ) : (
                      <svg width="48" height="48" viewBox="0 0 16 16" aria-hidden="true">
                        <path d={markPaths[marks.shape]} fill={site.color} />
                      </svg>
                    )}
                    <input className="field letters" value={site.letter} aria-label={say("Letters on the {site} badge", { site: say(title) })} autoComplete="off" spellCheck={false} data-user-content="" onChange={(event) => set(site.id, { letter: graphemes(event.currentTarget.value).slice(0, 3).join("") }, `letter-${site.id}`)} />
                    <input type="color" value={site.color} aria-label={say("Colour of the {site} badge", { site: say(title) })} onChange={(event) => set(site.id, { color: event.currentTarget.value }, `mark-${site.id}`)} />
                  </div>
                ) : null}
                {site.on && font && !fontCovers(font, site.letter) ? <p className="hint">The badge can only show Latin letters, digits and common signs.</p> : null}
              </div>
            );
          })}
        </>
      ) : null}
    </Part>
  );
}

/** Everything that makes up the look, in the order in which people usually decide it. */
export function DesignPanel() {
  return (
    <section className="desk-design" aria-label="Design">
      <Source />
      <Colours />
      <Shape />
      <SmallSizes />
      <Night />
      <TestSites />
    </section>
  );
}
