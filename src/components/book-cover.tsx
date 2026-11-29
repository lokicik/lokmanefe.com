"use client";

import Image from "next/image";
import { useState } from "react";
import { BookOpen } from "lucide-react";

type BookCoverProps = {
  title: string;
  coverImage?: string;
};

const PRE_SIZED_COVER_HOSTS = new Set([
  "books.google.com",
  "encrypted-tbn0.gstatic.com",
  "encrypted-tbn2.gstatic.com",
]);

function normalizeBookCover(rawUrl?: string): {
  src?: string;
  unoptimized: boolean;
} {
  if (!rawUrl) return { src: undefined, unoptimized: false };
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "http:" && parsed.hostname === "books.google.com") {
      parsed.protocol = "https:";
    }
    return {
      src: parsed.toString(),
      unoptimized: PRE_SIZED_COVER_HOSTS.has(parsed.hostname),
    };
  } catch {
    return { src: rawUrl, unoptimized: false };
  }
}

export function BookCover({ title, coverImage }: BookCoverProps) {
  const [failedCoverUrl, setFailedCoverUrl] = useState<string | null>(null);
  const { src, unoptimized } = normalizeBookCover(coverImage);
  const hasCover = Boolean(src && src !== failedCoverUrl);

  return (
    <div className="w-full lg:w-64 flex justify-center lg:justify-start flex-shrink-0">
      {hasCover ? (
        <div className="relative w-48 h-72 bg-muted rounded-lg overflow-hidden shadow-lg">
          <Image
            src={src!}
            alt={`${title} cover`}
            className="object-contain w-full h-full outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            width={192}
            height={288}
            sizes="192px"
            priority
            fetchPriority="high"
            unoptimized={unoptimized}
            referrerPolicy="no-referrer"
            onError={() => setFailedCoverUrl(src ?? null)}
          />
        </div>
      ) : (
        <div
          className="w-48 h-72 bg-muted rounded-lg flex flex-col items-center justify-center gap-3 text-muted-foreground"
          role="img"
          aria-label={`No cover available for ${title}`}
        >
          <BookOpen
            aria-hidden="true"
            className="h-16 w-16"
            strokeWidth={1.25}
          />
          <span className="max-w-36 text-center text-xs text-pretty">
            Cover unavailable
          </span>
        </div>
      )}
    </div>
  );
}
