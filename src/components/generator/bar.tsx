"use client";
import { ChevronDown, Ellipsis, FolderOpen, Globe, Redo2, RotateCcw, Shapes, Undo2 } from "lucide-react";
import { closeFlyout, Flyout } from "@/components/site/flyout";
import { type Draft, SendMenu } from "@/kit";
import { FILES, siteName } from "@/lib/icon/snippets";
import { useDesk } from "./desk-context";

function Saved({ draft: { savedAt, pending, refused } }: { draft: Draft }) {
  if (refused) return <span className="saved" role="status">This browser keeps nothing. Download the ZIP before you leave.</span>;
  return (
    <span className="saved" role="status">
      {pending ? "Saving…" : savedAt ? "Kept in this browser" : ""}
    </span>
  );
}

/** The main button: always in the same place, on a phone at the foot of the window. */
export function DownloadButtons({ up = false }: { up?: boolean }) {
  const { built } = useDesk();
  const { busy, download } = built;
  return (
    <div className="download" data-up={up || undefined}>
      <button type="button" className="btn main" disabled={busy} onClick={() => void download("standard")}>
        Download ZIP
      </button>
      <Flyout className="btn main download-more" label="Other packages" title="Other packages" disabled={busy} button={<ChevronDown size={22} strokeWidth={2.5} aria-hidden="true" />}>
        <button
          type="button"
          className="choice"
          onClick={(event) => {
            closeFlyout(event.currentTarget);
            void download("standard");
          }}
        >
          ZIP for any website
        </button>
        <button
          type="button"
          className="choice"
          onClick={(event) => {
            closeFlyout(event.currentTarget);
            void download("next");
          }}
        >
          ZIP for Next.js
        </button>
      </Flyout>
    </div>
  );
}

/** The row under the tabs. Where a browser has the address, this one has the name of the site. */
export function DeskBar({ draft, onStartOver, canStartOver }: { draft: Draft; onStartOver: () => void; canStartOver: boolean }) {
  const { work, history, built, changeApp, pick, takeSample } = useDesk();
  const { undo, redo, canUndo, canRedo } = history;
  const { app } = work;
  const vector = built.pkg?.hasSvg ?? true;
  const parcel = vector ? { name: FILES.svg, type: "image/svg+xml" } : { name: FILES.any512, type: "image/png" };
  return (
    <div className="desk-bar">
      <button type="button" className="icon-button" disabled={!canUndo} aria-label="Undo" title="Undo" onClick={undo}>
        <Undo2 size={21} aria-hidden="true" />
      </button>
      <button type="button" className="icon-button" disabled={!canRedo} aria-label="Redo" title="Redo" onClick={redo}>
        <Redo2 size={21} aria-hidden="true" />
      </button>
      <label className="address">
        <Globe size={17} aria-hidden="true" />
        <span>Site name</span>
        <input value={app.name} maxLength={60} placeholder={siteName({ ...app, name: "" })} autoComplete="off" data-user-content="" onChange={(event) => changeApp({ name: event.currentTarget.value }, "site-name")} />
      </label>
      <Saved draft={draft} />
      <SendMenu
        like={parcel}
        className="btn send"
        iconSize={18}
        make={async () => {
          const pkg = await built.make();
          const file = pkg.files.find(({ path }) => path === parcel.name);
          return file ? [new File([new Uint8Array(file.bytes)], parcel.name, { type: parcel.type })] : [];
        }}
      />
      <Flyout className="icon-button" label="More" title="More" button={<Ellipsis size={22} aria-hidden="true" />}>
        <button
          type="button"
          className="choice"
          onClick={(event) => {
            closeFlyout(event.currentTarget);
            pick();
          }}
        >
          <FolderOpen size={19} aria-hidden="true" />
          Open a picture or a ZIP
        </button>
        <button
          type="button"
          className="choice"
          onClick={(event) => {
            closeFlyout(event.currentTarget);
            takeSample();
          }}
        >
          <Shapes size={19} aria-hidden="true" />
          Try a sample picture
        </button>
        <button
          type="button"
          className="choice"
          disabled={!canStartOver}
          onClick={(event) => {
            closeFlyout(event.currentTarget);
            onStartOver();
          }}
        >
          <RotateCcw size={19} aria-hidden="true" />
          Start over
        </button>
      </Flyout>
      <DownloadButtons />
    </div>
  );
}
