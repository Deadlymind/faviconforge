"use client";
// The parts of the workspace that only a phone shows: the icon as a strip above the controls, and the
// tabs at the foot of the window with the download beside them.
import { FirstIcon } from "@/components/home/first";
import { Drawn } from "@/components/places/drawn";
import { PixelIcon } from "@/components/site/pixel-icon";
import type { Art } from "@/lib/art";
import { useSay } from "@/lib/hooks";
import { DownloadButtons } from "./bar";
import { type Pane, useDesk } from "./desk-context";

const panes: readonly { id: Pane; title: string; icon: Art }[] = [
  { id: "paint", title: "Pixels", icon: "grid" },
  { id: "design", title: "Design", icon: "pencil" },
  { id: "check", title: "Check", icon: "lens" },
  { id: "files", title: "Files", icon: "box" },
];

/** The sizes that matter, in one glance, while the controls have the rest of the window. */
export function Peek() {
  const { drawing } = useDesk();
  const say = useSay();
  const sheet = drawing?.sheet;
  return (
    <div className="peek" role="img" aria-label={say("Your icon at 96, 48, 32 and 16 pixels")}>
      {sheet ? <Drawn sheet={sheet} purpose="app" size={288} shown={96} /> : <FirstIcon size={96} />}
      {([48, 32, 16] as const).map((size) => (sheet ? <Drawn key={size} sheet={sheet} purpose="tab" size={size} className="crisp" /> : <FirstIcon key={size} size={size} />))}
      {sheet ? <Drawn sheet={sheet} purpose="tab" size={16} shown={96} className="crisp" /> : <FirstIcon size={96} />}
    </div>
  );
}

export function PhoneNav({ pane, onPane }: { pane: Pane; onPane: (pane: Pane) => void }) {
  const { small, files } = useDesk().findings;
  // The check is out of sight here, so its tab says when there is something to look at.
  const wrong = !small.readable || Boolean(files?.some(({ state }) => state === "warn"));
  return (
    <div className="phone-nav">
      <nav aria-label="Workspace">
        {panes.map(({ id, title, icon }) => (
          <button
            key={id}
            type="button"
            aria-current={pane === id ? "true" : undefined}
            onClick={() => {
              onPane(id);
              window.scrollTo({ top: 0 });
            }}
          >
            <PixelIcon name={icon} size={24} />
            {title}
            {id === "check" && wrong ? (
              <span className="nav-flag">
                <span className="unseen">Something needs your attention</span>
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      <DownloadButtons up />
    </div>
  );
}
