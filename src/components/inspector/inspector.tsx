"use client";
import { Check, Download, FolderOpen, TriangleAlert, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { fileName, save, toast, useCommands, useIntake } from "@/kit";
import { sendWork, takeFiles } from "@/lib/handover";
import { calm, useSay, useSize } from "@/lib/hooks";
import { glance } from "@/lib/icon/bring";
import { bestSource, type Found, front, inspect, type Report } from "@/lib/icon/inspect";
import { canvasOf, designIn, lookInto, openFiles, pixelsOf } from "@/lib/icon/open";
import { cssColour, runsOf } from "@/lib/icon/pixels";
import { canvasToPng, createCanvas, context, canvasImageData } from "@/lib/icon/render";
import { oldIcon } from "@/lib/icon/sample";
import { workFrom } from "@/lib/icon/take-over";
import type { Work } from "@/lib/icon/types";
import { useLocale } from "@/use-locale";

const accept = ".ico,.cur,.png,.svg,.jpg,.jpeg,.gif,.webp,.avif,.bmp,.zip,.webmanifest,.json,.html,.htm,image/*,application/zip";
const baseName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);
const goTo = (part: HTMLElement | null): void => part?.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" });

type Opened = {
  name: string;
  bytes: number;
  sample: boolean;
  report: Report;
  /** The set was made here and brings what it was made from. */
  design: Work | null;
};
const first: Opened = (() => {
  const file = oldIcon();
  return { name: file.name, bytes: file.bytes.length, sample: true, report: inspect([file]), design: null };
})();

/** A long name is cut in the middle: names in one folder often differ at their end only. */
function ShortName({ of: name }: { of: string }) {
  const signs = Array.from(name);
  const cut = signs.length > 20 ? signs.length - 9 : signs.length;
  return (
    <small data-user-content="">
      <span>{signs.slice(0, cut).join("")}</span>
      {signs.slice(cut).join("")}
    </small>
  );
}

/** One picture, in any size. Small ones are drawn as shapes, so that they are in the page from the start. */
function Shown({ found, shown }: { found: Found; shown: number }) {
  const { pixels, width, height, kind } = found;
  const vector = pixels && width === height && width <= 48;
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (vector) return;
    let active = true;
    canvasOf(found).then(
      (picture) => {
        const element = canvas.current;
        if (!active || !element) return;
        element.width = picture.width;
        element.height = picture.height;
        element.getContext("2d")?.drawImage(picture, 0, 0);
      },
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [found, vector]);
  const longest = Math.max(width, height, 1);
  const box: CSSProperties = { width: (shown * (width || 1)) / longest, height: (shown * (height || 1)) / longest };
  if (vector) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} style={box} shapeRendering="crispEdges" aria-hidden="true">
        {runsOf(pixels, width).map(({ colour, d }) => (
          <path key={colour} fill={cssColour(colour)} d={d} />
        ))}
      </svg>
    );
  }
  return <canvas ref={canvas} width={1} height={1} style={box} className={kind === "svg" || longest > shown ? undefined : "crisp"} aria-hidden="true" />;
}

export function Inspector() {
  useLocale();
  const say = useSay();
  const written = useSize();
  const router = useRouter();
  const [opened, setOpened] = useState<Opened>(first);
  const [chosen, setChosen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { report, name, sample, design } = opened;
  const { pictures, needs, problems, others } = report;
  const picture = pictures.find(({ id }) => id === chosen) ?? front(report);
  const several = pictures.some(({ file }) => file !== pictures[0].file);

  // With many pictures the strip scrolls. The chosen one is always in sight.
  const cut = useRef<HTMLElement>(null);
  const strip = useRef<HTMLUListElement>(null);
  const shownId = picture?.id;
  useEffect(() => {
    const box = strip.current;
    const one = box?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!box || !one || !shownId) return;
    const { offsetTop: top, offsetHeight: height } = one;
    if (top < box.scrollTop || top + height > box.scrollTop + box.clientHeight) box.scrollTop = top - (box.clientHeight - height) / 2;
  }, [opened, shownId]);
  // Under the heading there is only room for half of the answer.
  useEffect(() => {
    if (!opened.sample) goTo(cut.current);
  }, [opened]);
  /** From the list below, which may be a long way down. */
  const look = (id: string) => {
    setChosen(id);
    if ((cut.current?.getBoundingClientRect().top ?? 0) < 0) goTo(cut.current);
  };

  const open = async (files: File[]) => {
    if (!files.length) return;
    setBusy(true);
    try {
      const next = await lookInto(await openFiles(files));
      if (!next.pictures.length && !next.problems.length) {
        toast.error(t("There is no icon in {name}", { name: files[0].name }), { description: t("Choose an ICO, PNG or SVG file, or a ZIP with such files.") });
        return;
      }
      const kept = files.length === 1 ? await designIn(files[0]).catch(() => null) : null;
      setOpened({ name: files.length > 1 ? t("{count} files", { count: files.length }) : files[0].name, bytes: files.reduce((sum, { size }) => sum + size, 0), sample: false, report: next, design: kept });
      setChosen(null);
    } catch (error) {
      toast.error(t(error instanceof Error ? error.message : "The file could not be opened."));
    } finally {
      setBusy(false);
    }
  };
  const intake = useIntake({ accept, multiple: true, onFiles: (files) => void open(files), dropText: say("Drop it to look inside") });
  useCommands([{ id: "open", title: say("Open an icon file"), group: say("File"), keys: "mod+o", run: intake.pick }]);

  // A file dropped on the home page or on the generator comes along.
  const started = useRef(false);
  const open_ = useRef(open);
  useEffect(() => {
    open_.current = open;
  });
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void takeFiles().then((files) => open_.current(files));
  }, []);

  const download = async (found: Found) => {
    try {
      const canvas = await canvasOf(found);
      save(new Blob([new Uint8Array(await canvasToPng(canvas))], { type: "image/png" }), fileName(`${baseName(found.file).replace(/\.[a-z]+$/i, "")}-${canvas.width}x${canvas.height}`, "png"));
    } catch {
      toast.error(t("This picture cannot be drawn."));
    }
  };

  const start = bestSource(pictures);
  const missing = needs.filter(({ found }) => !found).length;
  const goOn = async () => {
    if (design) {
      sendWork(design, "zip", name);
      router.push("/generator/");
      return;
    }
    if (!start) return;
    setBusy(true);
    try {
      const canvas = await canvasOf(start);
      const file = baseName(start.file).replace(/\.[a-z]+$/i, "");
      const blob = start.kind === "svg" && start.blob ? start.blob : new Blob([new Uint8Array(await canvasToPng(canvas))], { type: "image/png" });
      const small: Partial<Record<16 | 32, Uint8ClampedArray>> = {};
      for (const size of [16, 32] as const) {
        const found = needs.find(({ id }) => id === String(size))?.found;
        if (found) small[size] = await pixelsOf(found);
      }
      const view = createCanvas(32);
      const k = 32 / Math.max(canvas.width, canvas.height);
      context(view).drawImage(canvas, (32 - canvas.width * k) / 2, (32 - canvas.height * k) / 2, canvas.width * k, canvas.height * k);
      sendWork(workFrom({ name: `${file}.${start.kind === "svg" ? "svg" : "png"}`, blob, small, edge: glance(canvasImageData(view).data, 32).edge }), "inspector");
      router.push("/generator/");
    } catch {
      toast.error(t("This picture cannot be drawn."));
      setBusy(false);
    }
  };

  const about = (found: Found): string =>
    [
      found.kind === "svg" ? say("SVG, vector") : say("{width} × {height} px", { width: found.width, height: found.height }),
      found.colours && found.colours <= 256 ? say("{count} colours", { count: found.colours }) : found.bits ? say("{bits} bits per pixel", { bits: found.bits }) : "",
      written(found.bytes),
    ]
      .filter(Boolean)
      .join(", ");
  return (
    <div className="inspector" aria-busy={busy}>
      {intake.field}
      <div className="inspector-head">
        <h1>Look inside an icon file</h1>
        <div>
          <p>Drop a favicon.ico, single pictures or a ZIP with a whole set. You see every size in it, and what a website needs today.</p>
          <button type="button" className="btn" onClick={intake.pick}>
            <FolderOpen size={18} aria-hidden="true" />
            Choose a file
          </button>
        </div>
      </div>
      <section ref={cut} className="cut-open" aria-label="Pictures in the file">
        <div className="cut-front">{picture ? picture.broken ? <p>This picture is damaged and cannot be shown.</p> : <Shown key={picture.id} found={picture} shown={448} /> : <p>There is no picture in it.</p>}</div>
        <div className="cut-about">
          <p className="cut-name" role="status" translate="no">
            <strong className="pixel" data-user-content="">
              {name}
            </strong>
            <span>{sample ? say("A sample, built like an icon of 1999. Drop your own file anywhere on this page.") : pictures.length > 1 ? say("{count} pictures, {size}", { count: pictures.length, size: written(opened.bytes) }) : written(opened.bytes)}</span>
          </p>
          {picture ? (
            <div className="cut-chosen">
              <p data-user-content="">
                {baseName(picture.file) === name ? null : (
                  <>
                    <bdi>{baseName(picture.file)}</bdi>:{" "}
                  </>
                )}
                {about(picture)}
              </p>
              <button type="button" className="btn small" disabled={picture.broken} onClick={() => void download(picture)}>
                <Download size={16} aria-hidden="true" />
                Save as PNG
              </button>
            </div>
          ) : null}
        </div>
        <ul ref={strip} className="cut-strip">
          {pictures.map((found) => (
            <li key={found.id}>
              <button type="button" aria-pressed={found === picture} aria-label={about(found)} title={found.file} onClick={() => setChosen(found.id)}>
                <span>{found.broken ? <TriangleAlert size={24} aria-hidden="true" /> : <Shown found={found} shown={Math.min(96, Math.max(found.width, found.height) || 96)} />}</span>
                <b className="numbers" data-user-content="">
                  {found.kind === "svg" ? "SVG" : `${found.width} × ${found.height}`}
                </b>
                {several ? <ShortName of={baseName(found.file)} /> : null}
              </button>
            </li>
          ))}
        </ul>
      </section>
      <div className="findings">
        <section aria-labelledby="needs-title">
          <h2 id="needs-title" translate="no">
            {missing ? plural(missing, "{count} of {all} sizes is missing", "{count} of {all} sizes are missing", { all: needs.length }) : say("Every size is there")}
          </h2>
          <ul className="needs">
            {needs.map(({ id, title, where, found }) => (
              <li key={id} data-found={found ? "" : undefined}>
                {found ? <Check size={20} strokeWidth={2.5} aria-label={say("Found")} /> : <X size={20} strokeWidth={2.5} aria-label={say("Missing")} />}
                <strong>{title}</strong>
                <span>{where}</span>
                {found ? (
                  <button type="button" className="needs-file" data-user-content="" onClick={() => look(found.id)}>
                    {baseName(found.file)}
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
          {others.length ? <p className="hint" translate="no">{say("Also in there: {names}", { names: others.map(baseName).slice(0, 6).join(", ") + (others.length > 6 ? " …" : "") })}</p> : null}
        </section>
        <section aria-labelledby="problems-title">
          <h2 id="problems-title">{problems.length ? "What is wrong with it" : "Nothing is wrong with it"}</h2>
          {problems.length ? (
            <ul className="problems" translate="no">
              {problems.map(({ id, title, detail, values }) => (
                <li key={id}>
                  <TriangleAlert size={20} aria-hidden="true" />
                  <div>
                    <strong>{say(title, values)}</strong>
                    <p>{say(detail, values)}</p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p>Every picture in it can be drawn, is square and has the size that its file gives.</p>
          )}
          {design ? <p>The design is in this ZIP too. In the generator your letters, colours and painted pixels come back as they were.</p> : null}
          <button type="button" className="btn main" disabled={!(design ?? start) || busy} onClick={() => void goOn()}>
            {missing ? "Make the missing sizes" : "Go on in the generator"}
          </button>
          {(design ?? start) ? null : <p className="hint">There is no picture in it that could be used.</p>}
        </section>
      </div>
    </div>
  );
}
