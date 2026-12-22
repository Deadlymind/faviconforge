import type { MetadataRoute } from "next";
import { appManifest } from "@/kit/manifest";
import { siteConfig } from "@/lib/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return appManifest("faviconforge", {
    description: siteConfig.description,
    themeColor: "#dde3ea",
    backgroundColor: "#f7f9fb",
    shortcuts: [{ name: "Look inside an icon file", url: "/inspector/" }],
  });
}
