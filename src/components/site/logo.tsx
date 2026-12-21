import Link from "next/link";
import { cn } from "@/lib/utils";

/** A pixel-built "F" being struck: one pixel flies off the corner. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={cn("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="7" className="fill-brand" />
      <path d="M8 6h14v4h-8v4h6v4h-6v8H8z" className="fill-brand-foreground" />
      <path d="M22 22h4v4h-4z" className="fill-brand-foreground" opacity="0.55" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link translate="no" href="/" className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="font-heading text-[22px] leading-none font-extrabold tracking-wide">FaviconForge</span>
    </Link>
  );
}
