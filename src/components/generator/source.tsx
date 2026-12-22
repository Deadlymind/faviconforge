"use client";
import { ImageUp, RefreshCw, Trash2 } from "lucide-react";
import { type ChangeEvent, type CompositionEvent, useEffect, useRef, useState } from "react";
import { t } from "@/i18n";
import { fontChoices, getFontChoice, resolveWeight } from "@/lib/icon/fonts";
import { countGraphemes, graphemes, isEmoji } from "@/lib/icon/letters";
import type { SourceKind } from "@/lib/icon/types";
import { mostLetters } from "@/lib/icon/work";
import { useDesk } from "./desk-context";
import { Choices } from "./fields";

const kinds: readonly { value: SourceKind; label: string }[] = [
  { value: "text", label: "Letters" },
  { value: "emoji", label: "Emoji" },
  { value: "image", label: "Image" },
];
const suggestions = "🔥 ⚡ 🚀 ⭐ 🌙 🌈 🍀 🌵 🍋 🍕 ☕ 🎧 🎨 🎯 🧩 📚 📷 💡 🔑 🛒 💬 ❤️ 🐱 🦊 🐝 🐙 🦉 🏔️ 🌊 🏠 ✂️ 🧪 🎲 🪴 🧭 🛠️".split(" ");

/** Letters that take several keys (Japanese, Chinese, accents) are used once they are finished. */
function useWriting(value: string, onValue: (value: string) => void) {
  const [raw, setRaw] = useState<string | null>(null);
  return {
    value: raw ?? value,
    onChange: (event: ChangeEvent<HTMLInputElement>) => {
      const { value: next } = event.currentTarget;
      if ((event.nativeEvent as InputEvent).isComposing) {
        setRaw(next);
        return;
      }
      setRaw(null);
      onValue(next);
    },
    onCompositionEnd: (event: CompositionEvent<HTMLInputElement>) => {
      setRaw(null);
      onValue(event.currentTarget.value);
    },
  };
}

function Letters() {
  const { work, change } = useDesk();
  const { text, fontId, fontWeight } = work.design;
  const field = useWriting(text, (value) => change({ text: graphemes(value).slice(0, mostLetters).join("") }, "text"));
  const font = getFontChoice(fontId);
  return (
    <>
      <label className="stack">
        <span className="label">Text</span>
        <input {...field} className="field typed-letters" autoComplete="off" spellCheck={false} data-user-content="" />
      </label>
      <p className="hint">{countGraphemes(text) < mostLetters ? "One or two characters stay readable in a browser tab." : "Six characters are the most an icon takes."}</p>
      <label className="stack">
        <span className="label">Font</span>
        <select className="field" value={fontId} onChange={(event) => change({ fontId: event.currentTarget.value, fontWeight: resolveWeight(event.currentTarget.value, fontWeight) })}>
          {fontChoices.map(({ id, label, style }) => (
            <option key={id} value={id}>
              {`${label}, ${t(style).toLowerCase()}`}
            </option>
          ))}
        </select>
      </label>
      {font.weights.length > 1 ? <Choices label="Font weight" value={resolveWeight(fontId, fontWeight)} options={font.weights} onChange={(value) => change({ fontWeight: value })} /> : null}
    </>
  );
}

function Emoji() {
  const { work, change } = useDesk();
  const { emoji } = work.design;
  const field = useWriting(emoji, (value) => {
    // The newest emoji counts, so that another one can simply be typed behind it.
    const letters = graphemes(value).filter((letter) => letter.trim());
    change({ emoji: letters.findLast(isEmoji) ?? letters.at(-1) ?? "" }, "emoji");
  });
  return (
    <>
      <label className="stack">
        <span className="label">Emoji</span>
        <input {...field} className="field typed-letters" autoComplete="off" spellCheck={false} data-user-content="" />
      </label>
      <p className="hint">Paste any emoji, or pick one below.</p>
      <div className="emoji" role="group" aria-label="Emoji suggestions" data-user-content="">
        {suggestions.map((one) => (
          <button key={one} type="button" aria-pressed={one === emoji} onClick={() => change({ emoji: one })}>
            {one}
          </button>
        ))}
      </div>
    </>
  );
}

/** The file itself, small. */
function Thumb({ blob }: { blob: Blob }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(blob);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // eslint-disable-next-line @next/next/no-img-element -- a file from this device
  return <img ref={image} alt="" width={56} height={56} />;
}

function Brought() {
  const { work, drawing, pick, takeSample, dropPicture } = useDesk();
  const { picture } = work;
  const image = drawing?.assets.image ?? null;
  const error = drawing?.assets.pictureError ?? null;
  if (!picture) {
    return (
      <div className="drop">
        <p>Drop a picture anywhere on this page.</p>
        <div className="row">
          <button type="button" className="btn" onClick={pick}>
            <ImageUp size={18} aria-hidden="true" />
            Choose a file
          </button>
          <button type="button" className="btn plain" onClick={takeSample}>
            Try a sample
          </button>
        </div>
        <p className="hint">PNG, JPEG, WebP or SVG. A square image of 512 px or more works best.</p>
      </div>
    );
  }
  const size = image ? (image.isSvg ? t("SVG, vector") : t("{width} × {height} px", { width: image.width, height: image.height })) : "";
  return (
    <>
      <div className="brought">
        {/\.ico$/i.test(picture.name) ? null : <Thumb blob={picture.blob} />}
        <p data-user-content="">
          <strong>{picture.name}</strong>
          <span>{size}</span>
        </p>
      </div>
      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}
      <div className="row">
        <button type="button" className="btn small" onClick={pick}>
          <RefreshCw size={16} aria-hidden="true" />
          Replace
        </button>
        <button type="button" className="btn small" onClick={dropPicture}>
          <Trash2 size={16} aria-hidden="true" />
          Remove image
        </button>
      </div>
    </>
  );
}

/** What the icon shows: letters, an emoji or a picture. */
export function Source() {
  const { work, change } = useDesk();
  const { source } = work.design;
  return (
    <div className="part part-source">
      <Choices label="Source" unseen value={source} options={kinds} onChange={(value) => change({ source: value })} />
      {source === "text" ? <Letters /> : source === "emoji" ? <Emoji /> : <Brought />}
    </div>
  );
}
