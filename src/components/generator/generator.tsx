"use client";

import { useSearchParams } from "next/navigation";
import { FileArchive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Controls } from "./controls";
import { CrispnessPanel } from "./crispness-panel";
import { PackagePanel, SiteSettings, useDownloads } from "./package-panel";
import { ContextPreviews, IconImg, Stage } from "./previews";
import { SnippetPanel } from "./snippet-panel";
import { useGenerator, useHydrated } from "./use-generator";

function Heading({ id, title, text }: { id: string; title: string; text?: string }) {
  return (
    <div className="mb-3">
      <h2 id={id} className="font-heading text-[28px] leading-none font-extrabold tracking-wide">
        {title}
      </h2>
      {text ? <p className="mt-1.5 text-sm text-muted-foreground">{text}</p> : null}
    </div>
  );
}

function Workspace() {
  // ?text=, ?emoji= and ?bg= carry an icon over from the landing page demo.
  const gen = useGenerator(useSearchParams());
  const downloads = useDownloads(gen);
  const { renders } = gen;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl leading-none font-black tracking-wide sm:text-5xl">Favicon generator</h1>
          <p className="mt-2 max-w-2xl text-muted-foreground">
            Design the icon on the left. Every file updates as you go, and nothing leaves this browser tab.
          </p>
        </div>
        <Button
          size="lg"
          className="bg-brand px-4 font-semibold text-brand-foreground hover:bg-brand/85"
          disabled={!renders || downloads.busy !== null}
          onClick={() => void downloads.downloadZip("standard")}
        >
          {downloads.busy === "standard" ? <Loader2 className="animate-spin" /> : <FileArchive />} Download ZIP
        </Button>
      </div>

      {/* On small screens the controls scroll under a strip that keeps the icon in view. */}
      {renders ? (
        <div className="sticky top-14 z-30 -mx-4 mb-4 flex items-center gap-3 border-b border-border/70 bg-background/90 px-4 py-2 backdrop-blur-md sm:-mx-6 sm:px-6 lg:hidden" aria-hidden="true">
          <IconImg src={renders.previews.master} size={36} className="size-9" />
          <IconImg src={renders.previews.tab32} size={32} />
          <IconImg src={renders.previews.tab16} size={16} />
          <span className="ms-auto text-xs text-muted-foreground">Live preview</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[23.5rem_minmax(0,1fr)]">
        <aside aria-label="Icon design" className="lg:sticky lg:top-[4.5rem] lg:max-h-[calc(100dvh-5.5rem)] lg:overflow-y-auto lg:rounded-xl">
          <Controls gen={gen} />
        </aside>

        {renders ? (
          <div className="min-w-0 space-y-9">
            <section aria-labelledby="preview">
              <h2 id="preview" className="sr-only">
                Preview
              </h2>
              <Stage previews={renders.previews} />
            </section>
            <section aria-labelledby="check">
              <Heading id="check" title="16 px check" text="Most people only ever see your icon in a browser tab, at 16 pixels." />
              <CrispnessPanel gen={gen} renders={renders} />
            </section>
            <section aria-labelledby="context">
              <Heading id="context" title="In context" text="The same files, shown where browsers and phones put them." />
              <div className="rounded-xl border bg-card p-4 sm:p-5">
                <ContextPreviews previews={renders.previews} name={gen.app.shortName.trim() || gen.app.name} />
              </div>
            </section>
            <section aria-labelledby="site">
              <Heading id="site" title="Site details" text="Used in the web manifest and the HTML snippet." />
              <SiteSettings gen={gen} renders={renders} />
            </section>
            <section aria-labelledby="files">
              <Heading id="files" title="Your files" />
              <PackagePanel gen={gen} downloads={downloads} />
            </section>
            <section aria-labelledby="install">
              <Heading id="install" title="Add them to your site" />
              <SnippetPanel gen={gen} renders={renders} />
            </section>
          </div>
        ) : (
          <WorkspaceSkeleton aside={false} />
        )}
      </div>
    </div>
  );
}

function WorkspaceSkeleton({ aside = true }: { aside?: boolean }) {
  const panel = (
    <div className="space-y-6" aria-hidden="true">
      <div className="h-64 animate-pulse rounded-xl border bg-muted/50" />
      <div className="h-48 animate-pulse rounded-xl border bg-muted/50" />
    </div>
  );
  if (!aside) return panel;
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="font-heading text-4xl leading-none font-black tracking-wide sm:text-5xl">Favicon generator</h1>
      <p className="mt-2 mb-6 text-muted-foreground" role="status">
        Loading the generator…
      </p>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[23.5rem_minmax(0,1fr)]">
        <div className="h-[32rem] animate-pulse rounded-xl border bg-muted/50" aria-hidden="true" />
        {panel}
      </div>
    </div>
  );
}

export function GeneratorSkeleton() {
  return <WorkspaceSkeleton />;
}

export function Generator() {
  // The design is restored from this browser's storage, so it only renders on the client.
  const hydrated = useHydrated();
  return hydrated ? <Workspace /> : <WorkspaceSkeleton />;
}
