"use client";
import { CircleCheck, Lightbulb, TriangleAlert, Wrench } from "lucide-react";
import { useMemo } from "react";
import { FirstIcon, firstCheck } from "@/components/home/first";
import { Drawn } from "@/components/places/drawn";
import { useDense, useSay } from "@/lib/hooks";
import { analyzeCrispness, type Fix, withFixes } from "@/lib/icon/analyze";
import { makeSheet, type Sheet } from "@/lib/icon/sheet";
import { siteName } from "@/lib/icon/snippets";
import { useDesk } from "./desk-context";

const fixes: Record<Fix, string> = {
  firstLetter: "Use the first letter",
  noPadding: "Remove the padding",
  noBorder: "Drop the border",
  bolder: "Use the heaviest weight",
  snap: "Line up with the pixel grid",
};

/** The icon in its true size, in a light and in a dark tab. */
function Strip({ theme, sheet, name }: { theme: "light" | "dark"; sheet: Sheet | undefined; name: string }) {
  const dense = useDense();
  return (
    <span className="strip" data-theme={theme} data-user-content="">
      {sheet ? <Drawn sheet={sheet} purpose="tab" size={dense ? 32 : 16} shown={16} className="crisp" /> : <FirstIcon size={16} />}
      <span>{name}</span>
    </span>
  );
}

/** The 16 px check: what most people will ever see of the icon, and what to do about it. */
export function Check() {
  const { work, history, drawing, night } = useDesk();
  const say = useSay();
  const sheet = drawing?.sheet;
  const found = useMemo(() => (sheet ? analyzeCrispness(sheet) : firstCheck), [sheet]);
  const { design } = work;
  const { suggested } = found;
  // Before and after, side by side: what the fixes would make of it, or what they have made.
  const other = useMemo(() => {
    if (!drawing) return null;
    const { look, assets } = drawing;
    if (suggested.length) return { title: "Simplified, suggested", sheet: makeSheet({ ...look, design: withFixes(look.design, suggested) }, assets), plain: drawing.sheet };
    if (look.design.small.enabled) return { title: "Simplified, in use", sheet: drawing.sheet, plain: makeSheet({ ...look, design: { ...look.design, small: { ...look.design.small, enabled: false } } }, assets) };
    return null;
  }, [drawing, suggested]);
  const fix = (list: readonly Fix[]) => history.set((now) => ({ ...now, design: withFixes(now.design, list) }));
  const name = siteName(work.app);
  const Sign = found.readable ? CircleCheck : TriangleAlert;
  return (
    <section className="check" aria-labelledby="check-title" data-good={found.readable || undefined}>
      <div className="strips" role="img" aria-label={say("The 16 pixel icon in a light and in a dark tab, in its real size")}>
        <Strip theme="light" sheet={sheet} name={name} />
        <Strip theme="dark" sheet={night ?? sheet} name={name} />
      </div>
      <h2 id="check-title">
        <Sign size={26} strokeWidth={2} aria-hidden="true" />
        <span aria-live="polite">{found.readable ? (design.small.enabled ? "The simplified icon reads well at 16 px" : "Reads well at 16 px") : "Hard to read at 16 px"}</span>
      </h2>
      {found.width ? (
        <dl className="facts numbers">
          <div>
            <dt>Mark</dt>
            <dd data-user-content="">
              {found.width} × {found.height} px
            </dd>
          </div>
          <div>
            <dt>Sharp pixels</dt>
            <dd data-user-content="">{Math.round((1 - found.soft / Math.max(1, found.ink)) * 100)}%</dd>
          </div>
          <div>
            <dt>Contrast</dt>
            <dd data-user-content="">{found.contrast.toFixed(1)}:1</dd>
          </div>
        </dl>
      ) : null}
      {found.issues.length ? (
        <ul className="issues">
          {found.issues.map(({ id, severity, title, detail, values, fix: remedy }) => (
            <li key={id} data-severity={severity}>
              {severity === "warn" ? <TriangleAlert size={17} aria-hidden="true" /> : <Lightbulb size={17} aria-hidden="true" />}
              <div>
                <strong translate="no">{say(title, values)}</strong>
                <p translate="no">{say(detail, values)}</p>
                {remedy ? (
                  <button type="button" className="btn small" onClick={() => fix([remedy])}>
                    {fixes[remedy]}
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {other ? (
        <div className="compare">
          <figure>
            <Drawn sheet={other.plain} purpose="tab" size={16} shown={80} className="crisp" />
            <figcaption>As designed</figcaption>
          </figure>
          <figure>
            <Drawn sheet={other.sheet} purpose="tab" size={16} shown={80} className="crisp" />
            <figcaption>{other.title}</figcaption>
          </figure>
          {suggested.length > 1 ? (
            <button type="button" className="btn small" onClick={() => fix(suggested)}>
              <Wrench size={16} aria-hidden="true" />
              Fix all of it
            </button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
