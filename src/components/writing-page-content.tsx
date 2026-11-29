"use client";

import { useCallback, useEffect, useMemo, useState, type MouseEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Calendar, ChevronDown, Clock, Search, X } from "lucide-react";
import { filterWritings } from "@/lib/archive-filters";
import type { MarkdownWriting } from "@/lib/markdown-writing";
import { formatDate } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export type WritingListItem = Pick<
  MarkdownWriting,
  | "slug"
  | "title"
  | "date"
  | "type"
  | "tags"
  | "excerpt"
  | "description"
  | "wordCount"
  | "readingTime"
  | "content"
>;

interface WritingsPageContentProps {
  initialWritings: WritingListItem[];
  queryString: string;
}

const numberFormatter = new Intl.NumberFormat("en-US");

function parseWritingFilters(qs: string) {
  const params = new URLSearchParams(qs);
  return {
    q: params.get("q") ?? "",
    filter: params.get("filter") || "all",
    year: params.get("year") || "all",
  };
}

function buildWritingQueryString({
  q,
  filter,
  year,
}: {
  q: string;
  filter: string;
  year: string;
}): string {
  const params = new URLSearchParams();
  const trimmedQuery = q.trim();
  if (trimmedQuery) {
    params.set("q", trimmedQuery);
  }
  if (filter !== "all") {
    params.set("filter", filter);
  }
  if (year !== "all") {
    params.set("year", year);
  }
  return params.toString();
}

function isUnmodifiedLeftClick(event: MouseEvent<HTMLAnchorElement>) {
  return (
    !event.defaultPrevented &&
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey
  );
}

export function WritingsPageContent({
  initialWritings,
  queryString,
}: WritingsPageContentProps) {
  const pathname = usePathname();
  const initialFilters = useMemo(
    () => parseWritingFilters(queryString),
    [queryString]
  );
  const [searchQuery, setSearchQuery] = useState(initialFilters.q);
  const [activeFilter, setActiveFilter] = useState(initialFilters.filter);
  const [selectedYear, setSelectedYear] = useState(initialFilters.year);
  const [isYearPopoverOpen, setIsYearPopoverOpen] = useState(false);

  const showSearch = initialWritings.length >= 6 || Boolean(initialFilters.q);

  useEffect(() => {
    setSearchQuery(initialFilters.q);
    setActiveFilter(initialFilters.filter);
    setSelectedYear(initialFilters.year);
  }, [initialFilters]);

  useEffect(() => {
    const controller = new AbortController();
    const syncFromLocation = () => {
      const parsed = parseWritingFilters(window.location.search.slice(1));
      setSearchQuery(parsed.q);
      setActiveFilter(parsed.filter);
      setSelectedYear(parsed.year);
    };
    window.addEventListener("popstate", syncFromLocation, {
      signal: controller.signal,
    });
    return () => controller.abort();
  }, []);

  const syncUrl = useCallback(
    (next: { q: string; filter: string; year: string }) => {
      const query = buildWritingQueryString(next);
      const nextUrl = query ? `${pathname}?${query}` : pathname;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (nextUrl !== currentUrl) {
        window.history.replaceState(null, "", nextUrl);
      }
    },
    [pathname]
  );

  const counts = useMemo(
    () => ({
      all: initialWritings.length,
      articles: initialWritings.filter((writing) => writing.type === "article")
        .length,
      stories: initialWritings.filter((writing) => writing.type === "story")
        .length,
    }),
    [initialWritings]
  );
  const showTypeFilters = counts.stories > 0 || activeFilter !== "all";

  const availableYears = useMemo(() => {
    return Array.from(
      new Set(
        initialWritings.map((writing) =>
          new Date(writing.date).getFullYear().toString()
        )
      )
    ).sort((a, b) => b.localeCompare(a));
  }, [initialWritings]);
  const showYearFilter = availableYears.length > 1 || selectedYear !== "all";

  useEffect(() => {
    if (!showSearch) return;
    const currentQ = new URLSearchParams(window.location.search).get("q") ?? "";
    if (searchQuery.trim() === currentQ) return;

    const timeout = window.setTimeout(() => {
      syncUrl({ q: searchQuery, filter: activeFilter, year: selectedYear });
    }, 250);

    return () => window.clearTimeout(timeout);
  }, [activeFilter, searchQuery, selectedYear, showSearch, syncUrl]);

  const filterHref = (overrides: { filter?: string; year?: string }) => {
    const query = buildWritingQueryString({
      q: searchQuery,
      filter: overrides.filter ?? activeFilter,
      year: overrides.year ?? selectedYear,
    });
    return query ? `${pathname}?${query}` : pathname;
  };

  const filteredWritings = useMemo(
    () =>
      filterWritings(initialWritings, {
        q: searchQuery,
        filter: activeFilter,
        year: selectedYear,
      }),
    [initialWritings, searchQuery, activeFilter, selectedYear]
  );

  return (
    <div className="mx-auto max-w-4xl">
      <header className="mb-10 sm:mb-12">
        <h1 className="text-4xl font-bold">Writing</h1>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          Notes on shipping software, debugging systems, and the occasional story.
        </p>
      </header>

      {(showSearch || showTypeFilters || showYearFilter) && (
        <section aria-label="Writing filters" className="mb-8 space-y-4">
          {showSearch && (
            <div>
              <label htmlFor="writing-search" className="sr-only">
                Search writing
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="writing-search"
                  name="writing-search"
                  type="search"
                  autoComplete="off"
                  placeholder="Search writing…"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  className="h-11 pl-10 pr-12"
                />
                {searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear writing search"
                    className="absolute right-0 top-1/2 -translate-y-1/2"
                  >
                    <X aria-hidden="true" className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            {showTypeFilters && (
              <div className="flex flex-wrap gap-2" aria-label="Writing type">
                <Button
                  variant={activeFilter === "all" ? "default" : "outline"}
                  size="sm"
                  asChild
                >
                  <a
                    href={filterHref({ filter: "all" })}
                    rel="nofollow"
                    aria-current={activeFilter === "all" ? "page" : undefined}
                    onClick={(event) => {
                      if (!isUnmodifiedLeftClick(event)) return;
                      event.preventDefault();
                      setActiveFilter("all");
                      syncUrl({
                        q: searchQuery,
                        filter: "all",
                        year: selectedYear,
                      });
                    }}
                  >
                    All ({counts.all})
                  </a>
                </Button>
                <Button
                  variant={activeFilter === "article" ? "default" : "outline"}
                  size="sm"
                  asChild
                >
                  <a
                    href={filterHref({ filter: "article" })}
                    rel="nofollow"
                    aria-current={activeFilter === "article" ? "page" : undefined}
                    onClick={(event) => {
                      if (!isUnmodifiedLeftClick(event)) return;
                      event.preventDefault();
                      setActiveFilter("article");
                      syncUrl({
                        q: searchQuery,
                        filter: "article",
                        year: selectedYear,
                      });
                    }}
                  >
                    Articles ({counts.articles})
                  </a>
                </Button>
                <Button
                  variant={activeFilter === "story" ? "default" : "outline"}
                  size="sm"
                  asChild
                >
                  <a
                    href={filterHref({ filter: "story" })}
                    rel="nofollow"
                    aria-current={activeFilter === "story" ? "page" : undefined}
                    onClick={(event) => {
                      if (!isUnmodifiedLeftClick(event)) return;
                      event.preventDefault();
                      setActiveFilter("story");
                      syncUrl({
                        q: searchQuery,
                        filter: "story",
                        year: selectedYear,
                      });
                    }}
                  >
                    Stories ({counts.stories})
                  </a>
                </Button>
              </div>
            )}

            {showYearFilter && (
              <Popover
                open={isYearPopoverOpen}
                onOpenChange={setIsYearPopoverOpen}
              >
                <PopoverTrigger asChild>
                  <Button variant="outline" size="sm" className="gap-2">
                    {selectedYear === "all" ? "All years" : selectedYear}
                    <ChevronDown aria-hidden="true" className="h-4 w-4" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end" className="w-36 p-1">
                  <Button
                    variant={selectedYear === "all" ? "secondary" : "ghost"}
                    size="sm"
                    asChild
                    className="w-full justify-start"
                  >
                    <a
                      href={filterHref({ year: "all" })}
                      rel="nofollow"
                      onClick={(event) => {
                        setIsYearPopoverOpen(false);
                        if (!isUnmodifiedLeftClick(event)) return;
                        event.preventDefault();
                        setSelectedYear("all");
                        syncUrl({
                          q: searchQuery,
                          filter: activeFilter,
                          year: "all",
                        });
                      }}
                    >
                      All years
                    </a>
                  </Button>
                  {availableYears.map((year) => (
                    <Button
                      key={year}
                      variant={selectedYear === year ? "secondary" : "ghost"}
                      size="sm"
                      asChild
                      className="w-full justify-start"
                    >
                      <a
                        href={filterHref({ year })}
                        rel="nofollow"
                        onClick={(event) => {
                          setIsYearPopoverOpen(false);
                          if (!isUnmodifiedLeftClick(event)) return;
                          event.preventDefault();
                          setSelectedYear(year);
                          syncUrl({
                            q: searchQuery,
                            filter: activeFilter,
                            year,
                          });
                        }}
                      >
                        {year}
                      </a>
                    </Button>
                  ))}
                </PopoverContent>
              </Popover>
            )}
          </div>
        </section>
      )}

      {filteredWritings.length === 0 ? (
        <div className="border-t py-12 text-center">
          <p className="text-muted-foreground">No writing matches these filters.</p>
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {filteredWritings.map((writing) => {
            const visibleTags = writing.tags?.slice(0, 3) ?? [];
            const remainingTags = Math.max(
              0,
              (writing.tags?.length ?? 0) - visibleTags.length
            );

            return (
              <article key={writing.slug} className="group">
                <Link
                  href={`/writing/${writing.slug}`}
                  prefetch={false}
                  className="block rounded-sm py-7 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background sm:py-8"
                >
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted-foreground">
                    <Badge
                      variant={writing.type === "article" ? "default" : "secondary"}
                      className="capitalize"
                    >
                      {writing.type}
                    </Badge>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Calendar aria-hidden="true" className="h-4 w-4" />
                      <time>{formatDate(writing.date)}</time>
                    </span>
                    <span className="inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock aria-hidden="true" className="h-4 w-4" />
                      {writing.readingTime} min
                    </span>
                    {writing.wordCount > 0 && (
                      <span className="hidden whitespace-nowrap sm:inline">
                        {numberFormatter.format(writing.wordCount)} words
                      </span>
                    )}
                  </div>

                  <h2 className="mt-4 text-2xl font-bold leading-tight transition-colors group-hover:text-primary sm:text-3xl">
                    {writing.title}
                  </h2>

                  {writing.excerpt && (
                    <p className="mt-3 max-w-3xl text-lg leading-relaxed text-muted-foreground">
                      {writing.excerpt}
                    </p>
                  )}

                  {(visibleTags.length > 0 || remainingTags > 0) && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {visibleTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-muted/60 px-2 py-1 text-xs font-medium text-muted-foreground"
                        >
                          {tag}
                        </span>
                      ))}
                      {remainingTags > 0 && (
                        <span className="self-center text-xs text-muted-foreground">
                          +{remainingTags}
                        </span>
                      )}
                    </div>
                  )}

                  <span className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Read
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
