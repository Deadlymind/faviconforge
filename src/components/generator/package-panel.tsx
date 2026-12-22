"use client";
import { CircleCheck, Copy, Download, FileCode2, FileImage, Lightbulb, TriangleAlert } from "lucide-react";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { firstFiles } from "@/components/home/first";
import { t } from "@/i18n";
import { copy, readableSize, save } from "@/kit";
import { useSay } from "@/lib/hooks";
import { checkPackage } from "@/lib/icon/checks";
import type { PackageFile } from "@/lib/icon/package";
import { buildInlineSnippet, buildManifest, buildNextSitesSnippet, buildNextSnippet, buildSitesSnippet, fileGroups, FILES, siteName } from "@/lib/icon/snippets";
import { siteNames } from "@/lib/icon/marks";
import type { WebAppSettings } from "@/lib/icon/types";
import { useDesk } from "./desk-context";
import { Choices, ColourField, Toggle } from "./fields";

type Row = { name: string; purpose: string; picture: boolean; size: number; file: PackageFile | null };
const total = (files: readonly PackageFile[]): number => files.reduce((sum, { bytes }) => sum + bytes.length, 0);

function FileRow({ row }: { row: Row }) {
  const say = useSay();
  const { name, purpose, picture, size, file } = row;
  const Icon = picture ? FileImage : FileCode2;
  return (
    <li>
      <Icon size={18} aria-hidden="true" />
      <span className="file-name pixel" translate="no">
        {name}
      </span>
      <span className="file-size numbers" data-user-content="">
        {readableSize(size)}
      </span>
      <button type="button" className="icon-button" disabled={!file} aria-label={say("Download {name}", { name })} title={say("Download {name}", { name })} onClick={() => file && save(new Blob([new Uint8Array(file.bytes)], { type: file.mime }), file.name)}>
        <Download size={18} aria-hidden="true" />
      </button>
      <span className="file-use">{purpose}</span>
    </li>
  );
}

function Files() {
  const { work, drawing, built } = useDesk();
  const say = useSay();
  const { pkg, current, failed } = built;
  const sheet = drawing?.sheet;
  const checks = useMemo(() => (pkg && sheet ? checkPackage(pkg, work, sheet, drawing?.assets.fontFailed ?? false) : []), [pkg, sheet, work, drawing]);
  const rows: { group: string; rows: Row[] }[] = pkg
    ? fileGroups.map((group) => ({ group, rows: pkg.files.filter((file) => file.group === group && !file.site).map((file) => ({ name: file.name, purpose: file.purpose, picture: file.mime.startsWith("image/"), size: file.bytes.length, file })) }))
    : [{ group: "", rows: firstFiles.map((file) => ({ ...file, file: null })) }];
  if (failed) {
    return (
      <p className="alert" role="alert">
        The files could not be generated. Change something in the design, or reload the page: your work is kept.
      </p>
    );
  }
  return (
    <div className="files" data-current={current || undefined}>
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
      {rows.map(({ group, rows: list }) => (
        <div key={group} className="file-group">
          {group ? <h3>{group}</h3> : null}
          <ul>
            {list.map((row) => (
              <FileRow key={row.name} row={row} />
            ))}
          </ul>
        </div>
      ))}
      {pkg?.sites.map((id) => {
        const files = pkg.files.filter(({ site }) => site === id);
        return (
          <details key={id} className="file-group">
            <summary>
              <h3>{siteNames[id]}</h3>
              <span className="numbers" translate="no">
                {say("{count} files, {size}", { count: files.length, size: readableSize(total(files)) })}
              </span>
            </summary>
            <ul>
              {files.map((file) => (
                <FileRow key={file.path} row={{ name: file.name, purpose: file.purpose, picture: true, size: file.bytes.length, file }} />
              ))}
            </ul>
          </details>
        );
      })}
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
  const { work, changeApp } = useDesk();
  const { app } = work;
  return (
    <div className="site-form">
      <label className="stack">
        <span className="label">Site name</span>
        <input className="field" value={app.name} maxLength={60} placeholder={siteName({ ...app, name: "" })} autoComplete="off" data-user-content="" onChange={(event) => changeApp({ name: event.currentTarget.value }, "site-name")} />
      </label>
      <label className="stack">
        <span className="label">Short name (under the home screen icon)</span>
        <input className="field" value={app.shortName} maxLength={30} placeholder={siteName(app)} autoComplete="off" data-user-content="" onChange={(event) => changeApp({ shortName: event.currentTarget.value }, "short-name")} />
      </label>
      {(app.shortName.trim() || app.name.trim()).length > 12 ? <p className="hint">Phones cut names after about 12 letters.</p> : null}
      <label className="stack">
        <span className="label">Folder the icons are served from</span>
        <input className="field" value={app.basePath} maxLength={200} placeholder="/" autoComplete="off" spellCheck={false} dir="ltr" data-user-content="" onChange={(event) => changeApp({ basePath: event.currentTarget.value }, "folder")} />
      </label>
      <ColourField label="Theme colour (browser toolbar)" value={app.themeColor} onChange={(value) => changeApp({ themeColor: value }, "theme")} />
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
      <Toggle label="Include favicon.svg" checked={app.includeSvg} onChange={(on) => changeApp({ includeSvg: on })} hint="A vector icon that stays sharp at any size. Modern browsers prefer it over favicon.ico." />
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
    if (kind === "manifest") return buildManifest(work.app);
    if (kind === "next") return `${buildNextSnippet(work.app, pkg.hasSvg)}${pkg.sites.length ? `\n${buildNextSitesSnippet(pkg.sites, pkg.hasSvg)}` : ""}`;
    if (kind === "inline") {
      const file = pkg.files.find(({ path }) => path === (pkg.hasSvg ? FILES.svg : FILES.png32));
      return file ? buildInlineSnippet(file) : "";
    }
    return `${pkg.html}${pkg.sites.length ? `\n${buildSitesSnippet(pkg.sites)}` : ""}`;
  }, [pkg, kind, work.app]);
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
