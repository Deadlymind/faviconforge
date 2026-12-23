"use client";
import { CircleCheck, Copy, Download, FileCode2, FileImage, Lightbulb, TriangleAlert } from "lucide-react";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { firstFiles } from "@/components/home/first";
import { FileSize } from "@/components/site/file-size";
import { t } from "@/i18n";
import { copy, readableSize } from "@/kit";
import { useSay } from "@/lib/hooks";
import type { PackageFile } from "@/lib/icon/package";
import { buildHtmlSnippet, buildInlineSnippet, buildManifest, buildNextSitesSnippet, buildNextSnippet, buildSitesSnippet, fileGroups, FILES, siteName, themeOf } from "@/lib/icon/snippets";
import { siteNames } from "@/lib/icon/marks";
import type { WebAppSettings } from "@/lib/icon/types";
import { useDesk } from "./desk-context";
import { Choices, ColourField, Toggle } from "./fields";
import { SendIcon } from "./send-icon";

type Row = { name: string; path: string; purpose: string; picture: boolean; size: number };
const rowOf = ({ name, path, purpose, mime, bytes }: PackageFile): Row => ({ name, path, purpose, picture: mime.startsWith("image/"), size: bytes.length });
const total = (files: readonly PackageFile[]): number => files.reduce((sum, { bytes }) => sum + bytes.length, 0);

function FileRow({ row }: { row: Row }) {
  const { built } = useDesk();
  const say = useSay();
  const { name, path, purpose, picture, size } = row;
  const Icon = picture ? FileImage : FileCode2;
  return (
    <li>
      <Icon size={18} aria-hidden="true" />
      <span className="file-name pixel" translate="no">
        {name}
      </span>
      <span className="file-size numbers" data-user-content="">
        <FileSize bytes={size} />
      </span>
      <button type="button" className="icon-button" aria-label={say("Download {name}", { name })} title={say("Download {name}", { name })} onClick={() => void built.downloadFile(path)}>
        <Download size={18} aria-hidden="true" />
      </button>
      <span className="file-use">{purpose}</span>
    </li>
  );
}

/** What was found in the finished files. */
function PackageChecks() {
  const { built, findings } = useDesk();
  const say = useSay();
  const checks = findings.files;
  if (built.failed) {
    return (
      <p className="alert" role="alert">
        The files could not be generated. Change something in the design, or reload the page: your work is kept.
      </p>
    );
  }
  if (!checks) return <p className="checks quiet">Checking the files…</p>;
  return (
    <ul className="checks" aria-label="Checks of the package">
      {checks.map(({ id, state, text, detail, values }) => (
        <li key={id} data-state={state}>
          {state === "good" ? <CircleCheck size={17} aria-hidden="true" /> : state === "warn" ? <TriangleAlert size={17} aria-hidden="true" /> : <Lightbulb size={17} aria-hidden="true" />}
          <div>
            <span>{text}</span>
            {detail ? <p translate="no">{say(detail, values)}</p> : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The same on a phone, where the check of the small icon and the list of the files are not on one page. */
export function FileChecks() {
  return (
    <section className="file-checks" aria-labelledby="file-checks">
      <h2 id="file-checks">The finished files</h2>
      <PackageChecks />
    </section>
  );
}

function Files() {
  const { built } = useDesk();
  const say = useSay();
  const { pkg, current, download, busy } = built;
  const files = pkg ? pkg.files.filter(({ site }) => !site).map((file) => ({ ...rowOf(file), group: file.group })) : firstFiles.map((file) => ({ ...file, path: file.name }));
  return (
    <div className="files" data-current={current || undefined}>
      <PackageChecks />
      {fileGroups.map((group) => (
        <div key={group} className="file-group">
          <h3>{group}</h3>
          <ul>
            {files
              .filter((file) => file.group === group)
              .map((row) => (
                <FileRow key={row.name} row={row} />
              ))}
          </ul>
        </div>
      ))}
      {pkg?.sites.map((id) => {
        const marked = pkg.files.filter(({ site }) => site === id);
        return (
          <details key={id} className="file-group">
            <summary>
              <h3>{siteNames[id]}</h3>
              <span className="numbers" translate="no">
                {say("{count} files, {size}", { count: marked.length, size: readableSize(total(marked)) })}
              </span>
            </summary>
            <ul>
              {marked.map((file) => (
                <FileRow key={file.path} row={rowOf(file)} />
              ))}
            </ul>
          </details>
        );
      })}
      {/* On a phone the row at the top has no room for these. */}
      <div className="files-more">
        <button type="button" className="btn" disabled={busy} onClick={() => void download("next")}>
          ZIP for Next.js
        </button>
        <SendIcon className="btn" />
      </div>
    </div>
  );
}

const displays: readonly { value: WebAppSettings["display"]; label: string }[] = [
  { value: "standalone", label: "Its own window (standalone)" },
  { value: "minimal-ui", label: "Window with back button (minimal-ui)" },
  { value: "browser", label: "A normal browser tab" },
  { value: "fullscreen", label: "Full screen" },
];

function Site() {
  const { work, changeApp, support } = useDesk();
  const { app } = work;
  const vector = work.design.dark.enabled ? "The dark version is in this file only. Without it everybody sees the light one." : "A vector icon that stays sharp at any size. Modern browsers prefer it over favicon.ico.";
  return (
    <div className="site-form">
      <label className="stack">
        <span className="label">Site name</span>
        <input className="field" value={app.name} maxLength={60} placeholder={siteName({ ...app, name: "" })} autoComplete="off" dir="auto" data-user-content="" onChange={(event) => changeApp({ name: event.currentTarget.value }, "site-name")} />
      </label>
      <label className="stack">
        <span className="label">Short name (under the home screen icon)</span>
        <input className="field" value={app.shortName} maxLength={30} placeholder={siteName(app)} autoComplete="off" dir="auto" data-user-content="" onChange={(event) => changeApp({ shortName: event.currentTarget.value }, "short-name")} />
      </label>
      {(app.shortName.trim() || app.name.trim()).length > 12 ? <p className="hint">Phones cut names after about 12 letters.</p> : null}
      <label className="stack">
        <span className="label">Folder the icons are served from</span>
        <input className="field" value={app.basePath} maxLength={200} placeholder="/" autoComplete="off" spellCheck={false} dir="ltr" data-user-content="" onChange={(event) => changeApp({ basePath: event.currentTarget.value }, "folder")} />
      </label>
      <label className="stack">
        <span className="label">Start page of the installed site</span>
        <input className="field" value={app.startUrl} maxLength={200} placeholder="/" autoComplete="off" spellCheck={false} dir="ltr" data-user-content="" onChange={(event) => changeApp({ startUrl: event.currentTarget.value }, "start")} />
      </label>
      <div className="stack">
        <ColourField label="Theme colour (browser toolbar)" value={themeOf(work)} onChange={(value) => changeApp({ themeColor: value }, "theme")} />
        {app.themeColor ? (
          <button type="button" className="btn small" onClick={() => changeApp({ themeColor: "" })}>
            Use the colour of the icon
          </button>
        ) : (
          <p className="hint">It follows the background of the icon.</p>
        )}
      </div>
      <ColourField label="Splash screen background" value={app.backgroundColor} onChange={(value) => changeApp({ backgroundColor: value }, "splash")} />
      <label className="stack">
        <span className="label">When it is installed, open it in</span>
        <select className="field" value={app.display} onChange={(event) => changeApp({ display: event.currentTarget.value as WebAppSettings["display"] })}>
          {displays.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <Toggle
        label="Include favicon.svg"
        checked={app.includeSvg && !support.reason}
        disabled={Boolean(support.reason)}
        onChange={(on) => changeApp({ includeSvg: on })}
        hint={support.reason ?? vector}
      />
    </div>
  );
}

type Kind = "html" | "next" | "manifest" | "inline";
const kinds: readonly { value: Kind; label: string; about: string }[] = [
  { value: "html", label: "HTML", about: "Paste these tags into the head of your pages. They are in the ZIP too, as head.html." },
  { value: "next", label: "Next.js", about: "Where the files go, and the code beside them. The ZIP for Next.js is laid out like this." },
  { value: "manifest", label: "Manifest", about: "Tells Android and desktop browsers how to install your site. Included in the ZIP." },
  { value: "inline", label: "One line", about: "The icon inside the page itself, for a single file that has no folder." },
];

function Code() {
  const { work, built } = useDesk();
  const [kind, setKind] = useState<Kind>("html");
  const { pkg } = built;
  const code = useMemo(() => {
    if (!pkg) return "";
    if (kind === "manifest") return buildManifest(work);
    if (kind === "next") return `${buildNextSnippet(work, pkg.hasSvg)}${pkg.sites.length ? `\n${buildNextSitesSnippet(pkg.sites, pkg.hasSvg)}` : ""}`;
    if (kind === "inline") {
      const file = pkg.files.find(({ path }) => path === (pkg.hasSvg ? FILES.svg : FILES.png32));
      return file ? buildInlineSnippet(file) : "";
    }
    return `${buildHtmlSnippet(work, pkg.hasSvg)}${pkg.sites.length ? `\n${buildSitesSnippet(pkg.sites)}` : ""}`;
  }, [pkg, kind, work]);
  return (
    <div className="code">
      <Choices label="What to copy" unseen value={kind} options={kinds} onChange={setKind} />
      <p className="hint">{kinds.find(({ value }) => value === kind)?.about}</p>
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: it scrolls
        tabIndex={0}
        role="region"
        aria-label="Code"
      >
        <code>{code}</code>
      </pre>
      <button type="button" className="btn" disabled={!code} onClick={() => void copy(code, t("Copied the code"))}>
        <Copy size={18} aria-hidden="true" />
        Copy the code
      </button>
    </div>
  );
}

const tabs = [
  { id: "files", title: "Files", Panel: Files },
  { id: "site", title: "Site", Panel: Site },
  { id: "code", title: "Code", Panel: Code },
] as const;

/** The package: its files and checks, the details of the site, and the code that puts it there. */
export function PackagePanel() {
  const [open, setOpen] = useState<(typeof tabs)[number]["id"]>("files");
  const list = useRef<HTMLDivElement>(null);
  const move = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const at = tabs.findIndex(({ id }) => id === open);
    const next = (at + (document.documentElement.dir === "rtl" ? -by : by) + tabs.length) % tabs.length;
    setOpen(tabs[next].id);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };
  const { Panel } = tabs.find(({ id }) => id === open) ?? tabs[0];
  return (
    <section className="package" aria-label="Your package">
      <div ref={list} className="package-tabs" role="tablist" aria-label="Your package" onKeyDown={move}>
        {tabs.map(({ id, title }) => (
          <button key={id} type="button" role="tab" id={`package-${id}`} aria-selected={open === id} aria-controls="package" tabIndex={open === id ? 0 : -1} onClick={() => setOpen(id)}>
            {title}
          </button>
        ))}
      </div>
      <div id="package" role="tabpanel" aria-labelledby={`package-${open}`} className="package-body">
        <Panel />
      </div>
    </section>
  );
}
