import { ChevronLeft, ChevronRight, Lock, Plus, RotateCw } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { PixelIcon } from "@/components/site/pixel-icon";
import { directionOf } from "@/lib/icon/letters";
import { addressFor, sites } from "@/lib/sites";

type Props = {
  theme: "light" | "dark";
  /** The visitor's icon at 16 px. */
  icon: ReactNode;
  /** The same for a search result, where it is a little larger. */
  found?: ReactNode;
  name: string;
  /** Tabs in the window, the visitor's own included. */
  tabs: number;
  bookmarks?: boolean;
  label: string;
};

/** A picture of a browser window, with the icon in its tab, its bookmarks and a search result. */
export function BrowserWindow({ theme, icon, found, name, tabs, bookmarks = true, label }: Props) {
  const mine = Math.min(tabs - 1, Math.floor(tabs / 3));
  const others = sites.slice(0, tabs - 1);
  // A name that is too long is cut at its end, wherever that is.
  const reads = directionOf(name);
  return (
    <div className="window" data-theme={theme} role="img" aria-label={label} data-user-content="">
      <div className="window-tabs" style={{ "--tabs": tabs } as CSSProperties}>
        {others.slice(0, mine).map((site) => (
          <span key={site.title} className="window-tab">
            <PixelIcon name={site.icon} />
            <span dir="ltr">{site.title}</span>
          </span>
        ))}
        <span className="window-tab" data-front="">
          {icon}
          <span dir={reads}>{name}</span>
        </span>
        {others.slice(mine).map((site) => (
          <span key={site.title} className="window-tab">
            <PixelIcon name={site.icon} />
            <span dir="ltr">{site.title}</span>
          </span>
        ))}
        <Plus size={15} strokeWidth={2} className="window-plus" />
      </div>
      <div className="window-bar">
        <ChevronLeft size={18} />
        <ChevronRight size={18} />
        <RotateCw size={15} />
        <span className="window-address">
          <Lock size={12} />
          {addressFor(name)}
        </span>
      </div>
      {bookmarks ? (
        <div className="window-marks">
          <span>
            {icon}
            <span dir={reads}>{name}</span>
          </span>
          {sites.slice(4, 10).map((site) => (
            <span key={site.title}>
              <PixelIcon name={site.icon} />
              <span dir="ltr">{site.title}</span>
            </span>
          ))}
        </div>
      ) : null}
      {found ? (
        <div className="window-page">
          <div className="window-search" dir={reads}>
            {name.toLowerCase()}
          </div>
          <div className="window-result">
            <span className="window-badge">{found}</span>
            <span>
              <b dir={reads}>{name}</b>
              <small dir="ltr">{`https://${addressFor(name)}`}</small>
            </span>
            <strong dir={reads}>{name}</strong>
            <i />
            <i />
          </div>
        </div>
      ) : null}
    </div>
  );
}
