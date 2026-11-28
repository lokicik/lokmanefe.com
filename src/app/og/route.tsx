import { createSocialImage } from "@/lib/social-image";

// Preserve already-shared query URLs and arbitrary titles, with the existing
// CDN cache headers. New metadata uses the build-time /og/[title] route.
export async function GET(request: Request) {
  const title = new URL(request.url).searchParams.get("title");
  return createSocialImage(title ?? undefined, {
    cacheControl:
      "public, max-age=3600, s-maxage=86400, stale-while-revalidate=2592000",
    vercelCdnCacheControl:
      "public, s-maxage=2592000, stale-while-revalidate=2592000",
  });
}
