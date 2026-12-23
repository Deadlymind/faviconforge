"use client";
import { FileCode2, FileImage, Folder } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";
import { FileSize } from "@/components/site/file-size";
import { anchorOf, howToAdd } from "@/lib/faq";
import { useSeen } from "@/lib/hooks";
import type { Work } from "@/lib/icon/types";
import { usePackage } from "@/lib/use-package";
import type { Drawing } from "@/lib/use-sheet";
import { firstFiles } from "./first";

/** No page is made of more squares than this. Pictures as large as that do not belong on a website anyway. */
const mostSquares = 1200;

/** The package as a list of files. One square stands for about one kilobyte. */
export function Tree({ work, drawing }: { work: Work; drawing: Drawing | null }) {
  const box = useRef<HTMLElement>(null);
  const seen = useSeen(box);
  const { pkg, busy, download } = usePackage(work, drawing, seen);
  const files = pkg ? pkg.files.filter(({ site }) => !site).map(({ name, purpose, mime, bytes }) => ({ name, purpose, picture: mime.startsWith("image/"), size: bytes.length })) : firstFiles;
  return (
    <section ref={box} className="tree" aria-labelledby="tree-title">
      <div className="tree-words">
        <h2 id="tree-title">The whole package, and nothing you have to guess</h2>
        <p>Every file is made for one place and drawn at its own size. The tags for your page, a manifest for phones and your design are in there too: drop the ZIP here to go on with it. For Next.js there is another ZIP, laid out for its folders.</p>
        <p className="hint">One square is about one kilobyte. The sizes are those of the icon above.</p>
        <div className="tree-buttons">
          <button type="button" className="btn" disabled={busy} onClick={() => void download("standard")}>
            Download ZIP
          </button>
          <Link href={`/faq/#${anchorOf(howToAdd)}`}>{howToAdd}</Link>
        </div>
      </div>
      <div className="tree-files">
        <p className="tree-root">
          <Folder size={22} aria-hidden="true" />
          <span className="pixel" translate="no">
            favicons.zip
          </span>
        </p>
        <ul>
          {files.map(({ name, purpose, picture, size }) => (
            <li key={name}>
              {picture ? <FileImage size={18} aria-hidden="true" /> : <FileCode2 size={18} aria-hidden="true" />}
              <span className="pixel" translate="no">
                {name}
              </span>
              <span className="tree-size numbers" data-user-content="">
                <FileSize bytes={size} />
              </span>
              <span className="tree-use">{purpose}</span>
              <span className="tree-squares" aria-hidden="true">
                {Array.from({ length: Math.min(mostSquares, Math.max(1, Math.round(size / 1000))) }, (_, index) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: squares are all alike
                  <i key={index} />
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
