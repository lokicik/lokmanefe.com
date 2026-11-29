import type { Book } from "@/lib/markdown-books";
import type { MarkdownWriting } from "@/lib/markdown-writing";

export type FilterableBook = Pick<
  Book,
  "title" | "author" | "tags" | "status" | "completedDate" | "startDate"
>;

export type FilterableWriting = Pick<
  MarkdownWriting,
  "title" | "type" | "date" | "excerpt" | "tags" | "content"
>;

export function filterBooks<T extends FilterableBook>(
  books: T[],
  {
    q = "",
    status = "currently-reading",
    year = "all",
  }: {
    q?: string;
    status?: string;
    year?: string;
  }
): T[] {
  const query = q.trim().toLowerCase();
  return books.filter((book) => {
    if (
      query &&
      ![book.title, book.author, ...book.tags].some((value) =>
        value.toLowerCase().includes(query)
      )
    )
      return false;
    if (status !== "all" && book.status !== status) return false;
    const date = book.completedDate || book.startDate;
    return (
      year === "all" ||
      Boolean(date && new Date(date).getFullYear().toString() === year)
    );
  });
}

export function filterWritings<T extends FilterableWriting>(
  writings: T[],
  {
    q = "",
    filter = "all",
    year = "all",
  }: {
    q?: string;
    filter?: string;
    year?: string;
  }
): T[] {
  const query = q.trim().toLowerCase();
  return writings.filter((writing) => {
    if (filter !== "all" && writing.type !== filter) return false;
    if (
      year !== "all" &&
      new Date(writing.date).getFullYear().toString() !== year
    )
      return false;
    return (
      !query ||
      [
        writing.title,
        writing.excerpt ?? "",
        writing.content,
        ...(writing.tags ?? []),
      ].some((value) => value.toLowerCase().includes(query))
    );
  });
}
