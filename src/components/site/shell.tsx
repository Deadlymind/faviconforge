"use client";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { Kit } from "@/kit";
import { pages } from "@/lib/site";

const all = [{ href: "/", title: "Home" }, ...pages.map(({ href, title }) => ({ href, title }))];

/** What every page has around it: the theme, and the parts that all Loadout apps share. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
      <Kit app="faviconforge" pages={all} />
    </ThemeProvider>
  );
}
