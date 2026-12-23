"use client";
import { Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LanguageMenu } from "@/app/language";
import { DesignSwitch } from "@/design/DesignSwitch";
import { LoadoutButton } from "@/kit";
import { useWorn } from "@/lib/live";
import { pages } from "@/lib/site";
import { closeFlyout, Flyout } from "./flyout";
import { PixelIcon } from "./pixel-icon";
import { ThemeButton } from "./theme-button";

/** The icon of this browser tab, whichever it is right now. */
function TabIcon() {
  const worn = useWorn();
  // eslint-disable-next-line @next/next/no-img-element -- a few hundred bytes that are their own best size
  return <img className="brand-icon crisp" src={worn ?? "/kit/icons/faviconforge.svg"} alt="" width={24} height={24} data-worn={worn ? "" : undefined} />;
}

/** The strip of tabs at the top of every page. On a phone the pages fold into a menu. */
export function SiteHeader() {
  const here = usePathname();
  return (
    <header className="site-head">
      <Link href="/" className="tab brand" aria-current={here === "/" ? "page" : undefined} translate="no">
        <TabIcon />
        <span>FaviconForge</span>
      </Link>
      <nav className="site-tabs" aria-label="Main">
        {pages.map(({ href, title, icon }) => (
          <Link key={href} href={href} className="tab" aria-current={here === href ? "page" : undefined}>
            <PixelIcon name={icon} />
            {title}
          </Link>
        ))}
      </nav>
      <div className="site-tools">
        <DesignSwitch here="new" />
        <LanguageMenu />
        <ThemeButton />
        <Flyout className="icon-button pages-button" label="Menu" title="Menu" button={<Menu size={22} aria-hidden="true" />}>
          <nav aria-label="Main">
            {pages.map(({ href, title, icon }) => (
              <Link key={href} href={href} className="choice" aria-current={here === href ? "page" : undefined} onClick={(event) => closeFlyout(event.currentTarget)}>
                <PixelIcon name={icon} />
                {title}
              </Link>
            ))}
          </nav>
          <DesignSwitch here="new" row className="choice" />
        </Flyout>
        <LoadoutButton />
      </div>
    </header>
  );
}

export function SkipLink() {
  return (
    <a className="skip" href="#main">
      Skip to the content
    </a>
  );
}
