"use client";
import { FirstIcon } from "@/components/home/first";
import { BrowserWindow } from "@/components/places/browser-window";
import { Drawn } from "@/components/places/drawn";
import { useDense, useSay } from "@/lib/hooks";
import type { Sheet } from "@/lib/icon/sheet";
import { siteName } from "@/lib/icon/snippets";
import { useDesk } from "./desk-context";

/** The icon in a light and in a dark browser, both with the version they would show. */
export function Browsers() {
  const { work, drawing, night } = useDesk();
  const say = useSay();
  const dense = useDense();
  const name = siteName(work.app);
  const small = (sheet: Sheet | undefined) => (sheet ? <Drawn sheet={sheet} purpose="tab" size={dense ? 32 : 16} shown={16} className="crisp" /> : <FirstIcon size={16} />);
  const found = (sheet: Sheet | undefined) => (sheet ? <Drawn sheet={sheet} purpose="tab" size={48} shown={18} /> : <FirstIcon size={18} />);
  return (
    <div className="browsers">
      <BrowserWindow theme="light" icon={small(drawing?.sheet)} found={found(drawing?.sheet)} name={name} tabs={6} label={say("Your icon in a light browser")} />
      <BrowserWindow theme="dark" icon={small(night ?? drawing?.sheet)} found={found(night ?? drawing?.sheet)} name={name} tabs={6} label={say("Your icon in a dark browser")} />
    </div>
  );
}
