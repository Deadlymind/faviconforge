"use client";
import { type KeyboardEvent, useRef } from "react";
import { Browsers } from "./browsers";
import { useDesk, type View } from "./desk-context";
import { Large } from "./large";
import { Paint } from "./paint";
import { Phones } from "./phones";

export const views: readonly { id: View; title: string }[] = [
  { id: "16", title: "16 px" },
  { id: "32", title: "32 px" },
  { id: "large", title: "Large" },
  { id: "browser", title: "Browser" },
  { id: "phones", title: "Phone" },
];

/** The middle of the workspace: the icon, very large, in one of the places where it will be seen. */
export function Stage() {
  const { view, show } = useDesk();
  const tabs = useRef<HTMLDivElement>(null);
  const move = (event: KeyboardEvent) => {
    const at = views.findIndex(({ id }) => id === view);
    const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
    const to = { ArrowRight: at + rtl, ArrowLeft: at - rtl, Home: 0, End: views.length - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + views.length) % views.length;
    show(views[next].id);
    tabs.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };
  return (
    <section className="desk-stage" aria-label="Preview">
      <div ref={tabs} className="stage-tabs" role="tablist" aria-label="What to look at" onKeyDown={move}>
        {views.map(({ id, title }) => (
          <button key={id} type="button" role="tab" id={`view-${id}`} aria-selected={view === id} aria-controls="stage" tabIndex={view === id ? 0 : -1} onClick={() => show(id)}>
            {title}
          </button>
        ))}
      </div>
      <div id="stage" className="stage" role="tabpanel" aria-labelledby={`view-${view}`} data-view={view}>
        {view === "16" ? <Paint key="16" size={16} /> : view === "32" ? <Paint key="32" size={32} /> : view === "large" ? <Large /> : view === "browser" ? <Browsers /> : <Phones />}
      </div>
    </section>
  );
}
