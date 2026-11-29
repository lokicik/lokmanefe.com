import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";

const disallow = ["/cv", "/cv/editor", "/writing?*", "/reading?*"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow },
      { userAgent: "Slurp", allow: "/", disallow, crawlDelay: 1 },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
