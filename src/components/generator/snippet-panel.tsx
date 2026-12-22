"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { rtl, t } from "@/i18n";
import { notify } from "./notifications";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildHtmlSnippet, buildManifest, buildNextSnippet } from "@/lib/icon/snippets";
import type { Generator, RenderState } from "./use-generator";

// Translate the instruction as a sentence so the code can go wherever the
// language requires, while keeping punctuation out of the literal path or tag.
function Instruction({ text, literal }: { text: string; literal: string }) {
  const [before, after] = t(text).split(literal);
  return (
    <p translate="no" className="text-sm text-muted-foreground">
      {before}
      <bdi dir="ltr"><code className="font-mono text-[13px]">{literal}</code></bdi>
      {after}
    </p>
  );
}

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      notify("success", `${label} copied`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      notify("error", "Copying is blocked in this browser. Select the code and copy it by hand.");
    }
  };
  return (
    <div className="rounded-lg border bg-muted/50">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <span translate="no" aria-hidden="true" className="text-xs font-medium text-muted-foreground">{t(label)}</span>
        <Button size="sm" variant="outline" className="bg-card" onClick={() => void copy()}>
          {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <pre
        tabIndex={0}
        dir="ltr"
        aria-label={t(label)}
        className="max-h-96 overflow-auto p-4 font-mono text-[12.5px] leading-relaxed"
      >
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function SnippetPanel({ gen, renders }: { gen: Generator; renders: RenderState }) {
  const { app } = gen;
  const hasSvg = renders.svg.available && app.includeSvg;
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5">
      <Tabs defaultValue="html" dir={rtl() ? "rtl" : "ltr"}>
        <TabsList className="max-w-full">
          <TabsTrigger value="html" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs">HTML</TabsTrigger>
          <TabsTrigger value="next" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs"><bdi dir="ltr">Next.js app/</bdi></TabsTrigger>
          <TabsTrigger value="manifest" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs">site.webmanifest</TabsTrigger>
        </TabsList>
        <TabsContent value="html" className="space-y-3 pt-3">
          <Instruction
            text="Copy the files to the root of your site, then paste this inside <head> on every page."
            literal="<head>"
          />
          <CodeBlock code={buildHtmlSnippet(app, hasSvg)} label="HTML snippet" />
        </TabsContent>
        <TabsContent value="next" className="space-y-3 pt-3">
          <Instruction
            text="Next.js writes the tags itself when the files sit in app/. The “ZIP for Next.js” download is already laid out this way."
            literal="app/"
          />
          <CodeBlock code={buildNextSnippet(app, hasSvg)} label="Next.js setup" />
        </TabsContent>
        <TabsContent value="manifest" className="space-y-3 pt-3">
          <p className="text-sm text-muted-foreground">Included in the ZIP. It tells Android and desktop browsers how to install your site.</p>
          <CodeBlock code={buildManifest(app)} label="Web manifest" />
        </TabsContent>
      </Tabs>
    </div>
  );
}
