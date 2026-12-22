"use client";
import { SendMenu } from "@/kit";
import { FILES } from "@/lib/icon/snippets";
import { useDesk } from "./desk-context";

/** Hands the icon to another app: the drawing where there is one, else the largest picture. */
export function SendIcon({ className }: { className: string }) {
  const { built, support } = useDesk();
  const like = support.available ? { name: FILES.svg, type: "image/svg+xml" } : { name: FILES.any512, type: "image/png" };
  return (
    <SendMenu
      like={like}
      className={className}
      iconSize={18}
      make={async () => {
        const file = (await built.make()).files.find(({ path }) => path === like.name);
        return file ? [new File([new Uint8Array(file.bytes)], like.name, { type: like.type })] : [];
      }}
    />
  );
}
