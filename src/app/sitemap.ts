import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

const indexablePaths = ["/", "/about"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return indexablePaths.map((path) => ({
    url: new URL(path, env.APP_URL).toString(),
  }));
}
