import { Check, X } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { decodeIco } from "@/lib/icon/ico";
import { inspect } from "@/lib/icon/inspect";
import { cssColour, runsOf } from "@/lib/icon/pixels";
import { oldIcon } from "@/lib/icon/sample";

const file = oldIcon();
const pictures = decodeIco(file.bytes);
const { needs } = inspect([file]);

/** An icon file from 1999, taken apart. The page is delivered with it: no script has to draw it. */
export function OldFile({ onPick }: { onPick: () => void }) {
  return (
    <section className="old" aria-labelledby="old-title">
      <div className="old-pictures">
        {pictures.map(({ width, pixels }) => (
          <figure key={width} style={{ "--side": width } as CSSProperties}>
            <svg viewBox={`0 0 ${width} ${width}`} shapeRendering="crispEdges" aria-hidden="true">
              {pixels ? runsOf(pixels, width).map(({ colour, d }) => <path key={colour} fill={cssColour(colour)} d={d} />) : null}
            </svg>
            <figcaption className="pixel" translate="no">
              {width} × {width}
            </figcaption>
          </figure>
        ))}
      </div>
      <div className="old-words">
        <h2 id="old-title">What is inside your old icon?</h2>
        <p>This one was made in 1999: two pictures, sixteen colours. Drop your own ICO file or icon ZIP here. You see every size in it, and what a website needs today.</p>
        <ul className="old-needs" translate="no">
          {needs.map(({ id, title, found }) => (
            <li key={id} data-found={found ? "" : undefined}>
              {found ? <Check size={17} strokeWidth={2.5} aria-hidden="true" /> : <X size={17} strokeWidth={2.5} aria-hidden="true" />}
              <span className="pixel">{title}</span>
            </li>
          ))}
        </ul>
        <div className="old-buttons">
          <button type="button" className="btn" onClick={onPick}>
            Choose an icon file
          </button>
          <Link href="/inspector/">Open the inspector</Link>
        </div>
      </div>
    </section>
  );
}
