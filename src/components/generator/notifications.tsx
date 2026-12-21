"use client";

import { toast } from "sonner";
import { t } from "@/i18n";
import { useLocale } from "@/use-locale";

// A toast can outlive the editor interaction or a language change. Only show
// a native exception verbatim in English when no localized detail is available.
function Message({ text, fallback }: { text: string; fallback?: string }) {
  const lang = useLocale();
  const message = t(text);
  const useFallback = lang !== "en" && message === text && fallback;
  return <span translate="no">{useFallback ? t(useFallback) : message}</span>;
}

export function notify(kind: "success" | "warning" | "error", text: string) {
  toast[kind](<Message text={text} />);
}

export function notifyError(error: unknown, fallback: string) {
  const text = error instanceof Error && error.message ? error.message : fallback;
  toast.error(<Message text={text} fallback={fallback} />);
}
