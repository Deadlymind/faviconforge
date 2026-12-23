"use client";
import { readableSize } from "@/kit";
import { useMounted } from "@/lib/hooks";
import { englishSize } from "@/lib/size";

/**
 * A size as this browser writes numbers. The server does not know which browser asks, so until the page is awake it
 * stands there in English: with another text than the server's, React would throw the page away and draw it anew.
 */
export function FileSize({ bytes }: { bytes: number }) {
  return useMounted() ? readableSize(bytes) : englishSize(bytes);
}
