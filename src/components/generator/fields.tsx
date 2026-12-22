"use client";
// The controls of the workspace. Every field can be typed key by key: what is half written stays as it
// is, what makes sense is used at once, and what is out of range is put right on leaving.
import { type CSSProperties, type KeyboardEvent, type ReactNode, useId, useState } from "react";
import { normalizeHex } from "@/lib/icon/color";

type SliderProps = {
  label: string;
  value: number;
  range: readonly [number, number];
  step?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (value: number) => void;
};

const readNumber = (text: string): number | null => {
  const value = Number(text.trim().replace(",", ".").replace("\u2212", "-"));
  return text.trim() !== "" && Number.isFinite(value) ? value : null;
};

export function Slider({ label, value, range: [low, high], step = 1, unit = "%", disabled, onChange }: SliderProps) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  const within = (next: number) => Math.min(high, Math.max(low, Math.round(next / step) * step));
  const nudge = (event: KeyboardEvent) => {
    const by = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    setTyped(null);
    onChange(within(value + by * step * (event.shiftKey ? 10 : 1)));
  };
  return (
    <div className="slider">
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <span className="number">
        <input
          type="text"
          // Phones leave the minus sign out of their number pads.
          inputMode={low < 0 ? "text" : "decimal"}
          value={typed ?? String(Math.round(value * 100) / 100)}
          aria-label={label}
          disabled={disabled}
          autoComplete="off"
          onFocus={(event) => event.currentTarget.select()}
          onKeyDown={nudge}
          onChange={(event) => {
            const { value: text } = event.currentTarget;
            setTyped(text);
            const number = readNumber(text);
            if (number !== null && number >= low && number <= high) onChange(within(number));
          }}
          onBlur={() => {
            const number = typed === null ? null : readNumber(typed);
            setTyped(null);
            if (number !== null) onChange(within(number));
          }}
        />
        <span aria-hidden="true">{unit}</span>
      </span>
      <input
        id={id}
        type="range"
        min={low}
        max={high}
        step={step}
        value={value}
        disabled={disabled}
        style={{ "--at": `${((value - low) / (high - low)) * 100}%` } as CSSProperties}
        onChange={(event) => {
          setTyped(null);
          onChange(event.currentTarget.valueAsNumber);
        }}
      />
    </div>
  );
}

export function ColourField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null);
  return (
    <div className="stack">
      <span id={id} className="label">
        {label}
      </span>
      <div className="colour">
        <input
          type="color"
          value={value}
          aria-labelledby={id}
          onChange={(event) => {
            setTyped(null);
            onChange(event.currentTarget.value);
          }}
        />
        <input
          type="text"
          dir="ltr"
          className="field"
          value={typed ?? value}
          aria-labelledby={`${id} ${id}hex`}
          aria-invalid={typed !== null && !normalizeHex(typed)}
          maxLength={9}
          autoComplete="off"
          spellCheck={false}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            const { value: text } = event.currentTarget;
            setTyped(text);
            const hex = normalizeHex(text);
            if (hex) onChange(hex);
          }}
          onBlur={() => setTyped(null)}
        />
        <span id={`${id}hex`} className="unseen">
          Hex value
        </span>
      </div>
    </div>
  );
}

export function Choices<T extends string | number>({ label, value, options, unseen = false, onChange }: { label: string; value: T; options: readonly { value: T; label: string }[]; unseen?: boolean; onChange: (value: T) => void }) {
  const name = useId();
  return (
    <fieldset className="stack">
      <legend className={unseen ? "unseen" : "label"}>{label}</legend>
      <div className="choices">
        {options.map((option) => (
          <label key={option.value}>
            <input type="radio" className="unseen" name={name} checked={option.value === value} onChange={() => onChange(option.value)} />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, hint, checked, disabled, onChange }: { label: string; hint?: ReactNode; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }) {
  const id = useId();
  return (
    <div className="toggle">
      <label className="switch">
        <span className="label">{label}</span>
        <input type="checkbox" role="switch" checked={checked} disabled={disabled} aria-describedby={hint ? id : undefined} onChange={(event) => onChange(event.currentTarget.checked)} />
      </label>
      {hint ? (
        <p id={id} className="hint">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
