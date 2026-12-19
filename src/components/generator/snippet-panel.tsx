"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { buildHtmlSnippet, buildManifest, buildNextSnippet } from "@/lib/icon/snippets";
import type { Generator, RenderState } from "./use-generator";

function CodeBlock({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`${label} copied`);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Copying is blocked in this browser. Select the code and copy it by hand.");
    }
  };
  return (
    <div className="relative">
      <pre
        tabIndex={0}
        aria-label={label}
        className="max-h-96 overflow-auto rounded-lg border bg-muted/50 p-4 pr-24 font-mono text-[12.5px] leading-relaxed"
      >
        <code>{code}</code>
      </pre>
      <Button size="sm" variant="outline" className="absolute top-2.5 right-2.5 bg-card" onClick={() => void copy()}>
        {copied ? <Check /> : <Copy />} {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

export function SnippetPanel({ gen, renders }: { gen: Generator; renders: RenderState }) {
  const { app } = gen;
  const hasSvg = renders.svg.available && app.includeSvg;
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5">
      <Tabs defaultValue="html">
        <TabsList className="max-w-full">
          <TabsTrigger value="html" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs">HTML</TabsTrigger>
          <TabsTrigger value="next" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs">Next.js app/</TabsTrigger>
          <TabsTrigger value="manifest" className="px-3 max-[399px]:px-1.5 max-[399px]:text-xs">site.webmanifest</TabsTrigger>
        </TabsList>
        <TabsContent value="html" className="space-y-3 pt-3">
          <p className="text-sm text-muted-foreground">
            Copy the files to the root of your site, then paste this inside <code className="font-mono text-[13px]">&lt;head&gt;</code> on every page.
          </p>
          <CodeBlock code={buildHtmlSnippet(app, hasSvg)} label="HTML snippet" />
        </TabsContent>
        <TabsContent value="next" className="space-y-3 pt-3">
          <p className="text-sm text-muted-foreground">
            Next.js writes the tags itself when the files sit in <code className="font-mono text-[13px]">app/</code>. The “ZIP for Next.js” download is already laid out this way.
          </p>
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
