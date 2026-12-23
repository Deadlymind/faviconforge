"use client";
import { ImageUp, Undo2 } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Board, type Stroke } from "@/components/board/board";
import { Drawn } from "@/components/places/drawn";
import { plural } from "@/i18n";
import { useDense, useSay, useTouch } from "@/lib/hooks";
import { directionOf, readTyped } from "@/lib/icon/letters";
import { countTouched } from "@/lib/icon/pixels";
import { presets, wears } from "@/lib/icon/presets";
import type { Preset } from "@/lib/icon/presets";
import type { Work } from "@/lib/icon/types";
import type { Drawing } from "@/lib/use-sheet";
import { FirstIcon, firstCells } from "./first";

type Props = {
  work: Work;
  drawing: Drawing | null;
  onType: (typed: { emoji: string } | { text: string }) => void;
  onPreset: (preset: Preset) => void;
  onStroke: (stroke: Stroke) => void;
  onPicture: () => void;
  onOpen: () => void;
  undo: () => void;
  canUndo: boolean;
  /** Something is different from the first icon. */
  changed: boolean;
};

const typedIn = ({ design }: Work): string => (design.source === "emoji" ? design.emoji : design.source === "text" ? design.text : "");

/** The field in the headline. It looks like the icon that is made from it. */
function Typed({ work, onType, label }: { work: Work; onType: (value: string) => void; label: string }) {
  // What is in the field while somebody writes: Japanese or Chinese letters take several keys.
  const [raw, setRaw] = useState<string | null>(null);
  const value = raw ?? typedIn(work);
  const { bgMode, bgColor, bgColor2, textColor } = work.design;
  return (
    <span className="typed" dir={value ? directionOf(value) : undefined} style={{ background: bgMode === "transparent" ? "var(--chrome)" : bgMode === "gradient" ? `linear-gradient(${bgColor}, ${bgColor2})` : bgColor, color: textColor }}>
      <input
        value={value}
        size={Math.max(1, value.length)}
        aria-label={label}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        enterKeyHint="done"
        data-user-content=""
        onFocus={(event) => event.currentTarget.select()}
        onChange={(event) => {
          const { value: next } = event.currentTarget;
          if ((event.nativeEvent as InputEvent).isComposing) {
            setRaw(next);
            return;
          }
          setRaw(null);
          onType(next);
        }}
        onCompositionEnd={(event) => {
          setRaw(null);
          onType(event.currentTarget.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.nativeEvent.isComposing) event.currentTarget.blur();
        }}
      />
      <i className="typed-caret" />
    </span>
  );
}

/** One picture in its real size, with the name it has in the package. */
function TrueSize({ size, name, use, className = "", children }: { size: number; name: string; use: string; className?: string; children: ReactNode }) {
  return (
    <figure className={`true-size ${className}`}>
      {children}
      <figcaption>
        <b className="numbers" translate="no">
          {size} px
        </b>
        <span>{use}</span>
        <code>{name}</code>
      </figcaption>
    </figure>
  );
}

export function Hero({ work, drawing, onType, onPreset, onStroke, onPicture, onOpen, undo, canUndo, changed }: Props) {
  const say = useSay();
  const dense = useDense();
  const touch = useTouch();
  const [before, after] = say("Type {field} and look up").split("{field}");
  const painted = countTouched(work.touches[16]);
  const sheet = drawing?.sheet;
  const sharp = dense ? 2 : 1;
  /** The headline has room for three letters. Whoever typed more is told so. */
  const [full, setFull] = useState(false);
  const type = (value: string) => {
    const { typed, cut } = readTyped(value);
    setFull(cut);
    onType(typed);
  };
  const stroke = (made: Stroke) => {
    setFull(false);
    onStroke(made);
  };
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-title">
        <h1 id="hero-title" translate="no">
          {before}
          <Typed work={work} onType={type} label={say("Letters or an emoji")} />
          {after}
        </h1>
        <fieldset className="swatches">
          <legend className="unseen">Colours</legend>
          {presets.map((preset) => (
            <button
              key={preset.name}
              type="button"
              title={preset.name}
              aria-label={preset.name}
              aria-pressed={wears(work.design, preset)}
              data-clear={preset.light.bgMode === "transparent" || undefined}
              style={{ background: preset.light.bgMode === "gradient" ? `linear-gradient(${preset.light.bgColor}, ${preset.light.bgColor2})` : preset.light.bgMode === "solid" ? preset.light.bgColor : undefined, color: preset.light.textColor }}
              onClick={() => onPreset(preset)}
            />
          ))}
        </fieldset>
      </div>
      <div className="hero-words">
        <p>
          <span className="hero-why">That tiny square in the tab is your whole brand at 16 pixels.</span> <span>Make your favicon here, and take home every icon a website needs.</span>
        </p>
        <div className="hero-buttons">
          <Link href="/generator/" className="btn main" onClick={onOpen}>
            Open in the generator
          </Link>
          <button type="button" className="btn" onClick={onPicture}>
            <ImageUp size={19} aria-hidden="true" />
            Use a picture
          </button>
        </div>
      </div>
      <div className="squares">
        <div className="squares-board">
          <Board size={16} data={sheet?.data("tab", 16) ?? null} first={firstCells} onStroke={stroke} scrolls label="Your icon, 16 by 16 pixels" hint="Arrow keys move the cursor, the space bar flips a pixel. With Shift the arrow keys flip pixels as well." />
          <div className="squares-note">
            <p role="status">
              {full ? (
                "Three letters are the most here. The generator takes six."
              ) : painted ? (
                <span translate="no">{plural(painted, "{count} pixel painted by you", "{count} pixels painted by you")}</span>
              ) : changed ? (
                touch ? "The tab at the top wears it now. Tap or drag to flip pixels." : "The tab at the top wears it now. Click or drag to flip pixels."
              ) : touch ? (
                "Every square is one pixel. Tap or drag to flip them."
              ) : (
                "Every square is one pixel. Click or drag to flip them."
              )}
            </p>
            <button type="button" className="btn small" disabled={!canUndo} onClick={undo}>
              <Undo2 size={17} aria-hidden="true" />
              Undo
            </button>
          </div>
        </div>
        <TrueSize size={512} name="icon-512.png" use="Install prompt" className="size-512">
          {sheet ? <Drawn sheet={sheet} purpose="app" size={512 * sharp} shown={512} /> : <FirstIcon size={512} />}
        </TrueSize>
        <div className="squares-side">
          <TrueSize size={180} name="apple-touch-icon.png" use="iPhone home screen">
            {sheet ? <Drawn sheet={sheet} purpose="apple" size={180 * sharp} shown={180} /> : <FirstIcon size={180} tile />}
          </TrueSize>
          <div className="squares-small">
            <TrueSize size={32} name="favicon-32x32.png" use="Taskbar">
              {sheet ? <Drawn sheet={sheet} purpose="tab" size={32} className="crisp" /> : <FirstIcon size={32} />}
            </TrueSize>
            <TrueSize size={16} name="favicon-16x16.png" use="Browser tab">
              {sheet ? <Drawn sheet={sheet} purpose="tab" size={16} className="crisp" /> : <FirstIcon size={16} />}
            </TrueSize>
          </div>
        </div>
      </div>
    </section>
  );
}
