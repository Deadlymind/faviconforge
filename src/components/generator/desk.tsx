"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { plural, t } from "@/i18n";
import { toast, useCommands, useHistory, useIntake } from "@/kit";
import { sendFiles } from "@/lib/handover";
import { useDense, useSay } from "@/lib/hooks";
import { kindOf, pictureTypes, samplePicture } from "@/lib/icon/assets";
import { bringPicture } from "@/lib/icon/bring";
import { designIn } from "@/lib/icon/open";
import { countTouched } from "@/lib/icon/pixels";
import { makeSheet } from "@/lib/icon/sheet";
import { whyNoSvg } from "@/lib/icon/svg";
import { darkened, type IconDesign, type Picture, type Work } from "@/lib/icon/types";
import { changed, emptyWork, sameMark } from "@/lib/icon/work";
import { tabPicture, wear } from "@/lib/live";
import { usePackage } from "@/lib/use-package";
import { useDrawing } from "@/lib/use-sheet";
import { useLocale } from "@/use-locale";
import { DeskBar } from "./bar";
import { Check } from "./check";
import { type Brush, type Desk as DeskValue, DeskContext, type Pane, type View } from "./desk-context";
import { DesignPanel } from "./design-panel";
import { useFindings } from "./findings";
import { PhoneNav, Peek } from "./phone-parts";
import { FileChecks, PackagePanel } from "./package-panel";
import { Stage, views } from "./stage";
import { useOpening } from "./use-opening";

const none = emptyWork.touches;
const paintedIn = ({ touches }: Work): number => countTouched(touches[16]) + countTouched(touches[32]);
/** The size whose painted pixels are all that differs between two states. */
const sizeApart = (a: Work, b: Work): "16" | "32" | null => (a.design !== b.design || a.picture !== b.picture ? null : a.touches[16] !== b.touches[16] ? "16" : a.touches[32] !== b.touches[32] ? "32" : null);

export function Desk() {
  useLocale();
  const say = useSay();
  const router = useRouter();
  const own = useHistory<Work>(emptyWork);
  const { value: work, set, undo: back, redo: forth, canUndo, canRedo } = own;
  const drawing = useDrawing(work);
  const built = usePackage(work, drawing);
  const [view, show] = useState<View>("16");
  const [pane, setPane] = useState<Pane>("paint");

  // A step through painted pixels leads to their size. On another view nothing would be seen of it.
  const [stepped, setStepped] = useState<Work | null>(null);
  if (stepped && stepped !== work) {
    const size = sizeApart(stepped, work);
    setStepped(null);
    if (size && size !== view && view !== "browser") show(size);
    if (size) setPane("paint");
  }
  const here = useRef(own);
  useEffect(() => {
    here.current = own;
  });
  const undo = useCallback(() => {
    if (here.current.canUndo) setStepped(here.current.value);
    back();
  }, [back]);
  const redo = useCallback(() => {
    if (here.current.canRedo) setStepped(here.current.value);
    forth();
  }, [forth]);
  const history = useMemo(() => ({ ...own, undo, redo }), [own, undo, redo]);
  const draft = useOpening(history);
  const [brush, dip] = useState<Brush>({ tool: "pencil", ink: null, mirror: { x: false, y: false } });
  const setBrush = useCallback((next: Partial<Brush>) => dip((now) => ({ ...now, ...next })), []);

  // Pixels painted over the old mark mean nothing on another one. They are not taken away in silence.
  const lost = paintedIn(work);
  const tellLost = useCallback(() => {
    if (lost) toast(plural(lost, "Removed {count} painted pixel", "Removed {count} painted pixels"), { description: t("They belonged to the mark that was here before."), action: { label: t("Undo"), onClick: undo } });
  }, [lost, undo]);
  const change = useCallback<DeskValue["change"]>(
    (next, label) => {
      const after = (design: IconDesign): IconDesign => changed(design, typeof next === "function" ? next(design) : next);
      set((now) => {
        const design = after(now.design);
        return design === now.design ? now : { ...now, design, touches: sameMark(now.design, design) ? now.touches : none };
      }, label);
      if (!sameMark(work.design, after(work.design))) tellLost();
    },
    [work.design, set, tellLost],
  );
  const changeApp = useCallback<DeskValue["changeApp"]>(
    (next, label) =>
      set((now) => {
        const app = changed(now.app, next);
        return app === now.app ? now : { ...now, app };
      }, label),
    [set],
  );

  const bring = useCallback(
    async (picture: Picture) => {
      try {
        set(await bringPicture(picture));
        tellLost();
      } catch (error) {
        toast.error(t(error instanceof Error ? error.message : "The image could not be opened."));
      }
    },
    [set, tellLost],
  );
  const takeSample = useCallback(() => void bring(samplePicture()), [bring]);
  const dropPicture = useCallback(() => {
    set((now) => ({ ...now, picture: null, touches: none }));
    tellLost();
  }, [set, tellLost]);

  const take = async ([file]: File[]) => {
    if ((await kindOf(file, file.name)) !== "zip") {
      await bring({ name: file.name, blob: file });
      return;
    }
    let opened: Work | null;
    try {
      opened = await designIn(file);
    } catch (error) {
      toast.error(t("{name} could not be opened", { name: file.name }), { description: error instanceof Error ? t(error.message) : undefined });
      return;
    }
    if (opened) {
      set(opened);
      toast.success(t("Opened the design in {name}", { name: file.name }), { action: { label: t("Undo"), onClick: undo } });
      return;
    }
    // A set of icons that was not made here: the page that takes such files apart is another one.
    sendFiles([file]);
    toast(t("There is no design in {name}", { name: file.name }), { description: t("So here are the icons that are in it.") });
    router.push("/inspector/");
  };
  const intake = useIntake({ accept: `${pictureTypes},.zip,application/zip`, onFiles: (files) => void take(files), dropText: say("Drop a picture, or a ZIP that was made here") });
  const { pick } = intake;

  const startOver = useCallback(() => {
    if (work === emptyWork) return;
    set(emptyWork);
    toast(t("Started over"), { action: { label: t("Undo"), onClick: undo } });
  }, [work, set, undo]);

  // The browser tab wears the icon as long as somebody works on it.
  const dense = useDense();
  const mine = work !== emptyWork;
  const size = view === "32" || (dense && view !== "16") ? 32 : 16;
  useEffect(() => {
    if (!drawing) return;
    const timer = setTimeout(() => wear(mine ? tabPicture(drawing.sheet, size) : null), 60);
    return () => clearTimeout(timer);
  }, [drawing, mine, size]);
  useEffect(() => () => wear(null), []);

  // Only favicon.svg changes with the theme. Without that file nobody would ever see the dark version.
  const reason = drawing ? whyNoSvg(drawing.look.design, drawing.assets) : null;
  const available = work.app.includeSvg && !reason;
  const support = useMemo(() => ({ available, reason }), [available, reason]);
  const night = useMemo(() => (available && drawing?.look.design.dark.enabled ? makeSheet({ ...drawing.look, design: darkened(drawing.look.design) }, drawing.assets) : null), [available, drawing]);
  const findings = useFindings(work, drawing, night, built);

  const file = say("File");
  const edit = say("Edit");
  useCommands([
    { id: "download", title: say("Download ZIP"), group: file, keys: "mod+s", run: () => void built.download("standard"), whileWriting: true },
    { id: "download-next", title: say("Download the ZIP for Next.js"), group: file, run: () => void built.download("next") },
    { id: "open", title: say("Open a picture or a ZIP"), group: file, keys: "mod+o", run: pick, whileWriting: true },
    { id: "sample", title: say("Try a sample picture"), group: file, run: takeSample },
    { id: "undo", title: say("Undo"), group: edit, keys: "mod+z", run: undo, when: canUndo },
    { id: "redo", title: say("Redo"), group: edit, keys: ["mod+shift+z", "mod+y"], run: redo, when: canRedo },
    { id: "start-over", title: say("Start over"), group: edit, run: startOver, when: mine },
    ...views.map(({ id, title }, index) => ({
      id: `view-${id}`,
      title: say("Show: {view}", { view: say(title) }),
      group: say("View"),
      keys: String(index + 1),
      run: () => {
        show(id);
        setPane("paint");
      },
    })),
  ]);

  const desk = useMemo<DeskValue>(
    () => ({ work, history, drawing, night, support, built, findings, view, show, brush, setBrush, change, changeApp, pick, takeSample, dropPicture }),
    [work, history, drawing, night, support, built, findings, view, brush, setBrush, change, changeApp, pick, takeSample, dropPicture],
  );
  return (
    <DeskContext value={desk}>
      <main id="main" tabIndex={-1} className="desk" data-pane={pane}>
        <h1 className="unseen">Favicon generator</h1>
        {intake.field}
        <DeskBar draft={draft} onStartOver={startOver} canStartOver={mine} />
        <Peek />
        <DesignPanel />
        <Stage />
        <div className="desk-side">
          <Check />
          <FileChecks />
          <PackagePanel />
        </div>
        <PhoneNav pane={pane} onPane={setPane} />
      </main>
    </DeskContext>
  );
}
