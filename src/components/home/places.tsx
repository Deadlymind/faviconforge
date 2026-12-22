"use client";
import { type CSSProperties, useState } from "react";
import { BrowserWindow } from "@/components/places/browser-window";
import { Drawn } from "@/components/places/drawn";
import { Phone } from "@/components/places/phone";
import { useDense, useSay } from "@/lib/hooks";
import type { Drawing } from "@/lib/use-sheet";
import { FirstIcon } from "./first";

const places = [
  { title: "Browser tab", text: "Chrome, Edge and Firefox take the SVG. It stays sharp on every screen and can change its colours in a dark theme.", file: "favicon.svg" },
  { title: "Bookmarks", text: "Older browsers, Windows and many feed readers want the classic file, with three sizes in it.", file: "favicon.ico" },
  { title: "Search results", text: "Google recommends 48 pixels or more, and shows the icon in a circle.", file: "favicon-48x48.png" },
  { title: "Home screen", text: "iPhones round the corners themselves, so this one is a full square without holes.", file: "apple-touch-icon.png" },
];

/** Where the icon ends up: one crowded browser window and a phone in front of it. */
export function Places({ drawing, name }: { drawing: Drawing | null; name: string }) {
  const say = useSay();
  const dense = useDense();
  const [tabs, setTabs] = useState(20);
  const [dark, setDark] = useState(false);
  const sheet = drawing?.sheet;
  const small = sheet ? <Drawn sheet={sheet} purpose="tab" size={dense ? 32 : 16} shown={16} className="crisp" /> : <FirstIcon size={16} />;
  return (
    <section aria-labelledby="places-title">
      <div className="places">
        <div className="places-head">
          <h2 id="places-title">Twenty tabs later, only the square is left</h2>
          <div className="places-controls">
            <label className="places-slider">
              <span className="label">Tabs open</span>
              <input type="range" min={3} max={21} value={tabs} onChange={(event) => setTabs(event.currentTarget.valueAsNumber)} style={{ "--at": `${((tabs - 3) / 18) * 100}%` } as CSSProperties} />
              <output className="numbers" data-value="">
                {tabs}
              </output>
            </label>
            <label className="switch">
              <span className="label">Dark theme</span>
              <input type="checkbox" role="switch" checked={dark} onChange={(event) => setDark(event.currentTarget.checked)} />
            </label>
          </div>
        </div>
        <div className="places-scene">
          <BrowserWindow
            theme={dark ? "dark" : "light"}
            icon={small}
            found={sheet ? <Drawn sheet={sheet} purpose="tab" size={48} shown={18} /> : <FirstIcon size={18} />}
            name={name}
            tabs={tabs}
            label={say("Your icon in a browser tab, in the bookmarks and in a search result")}
          />
          <Phone launcher="ios" name={name} icon={sheet ? <Drawn sheet={sheet} purpose="apple" size={180} shown={60} /> : <FirstIcon size={60} tile />} label={say("Your icon on the home screen of a phone")} />
        </div>
      </div>
      <dl className="places-list">
        {places.map(({ title, text, file }) => (
          <div key={file}>
            <dt>{title}</dt>
            <dd>
              {text} <code>{file}</code>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
