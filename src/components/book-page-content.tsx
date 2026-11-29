import { Suspense } from "react";
import type { Book } from "@/lib/markdown-books";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Star, Calendar } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import {
  ReadingBackLink,
  ReadingBackLinkFromQuery,
} from "@/components/reading-back-link";

type Props = {
  book: Book;
  content?: string;
};

function formatBookDate(dateStr: string): string {
  return dateStr.length === 4
    ? dateStr
    : new Date(dateStr).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
}

export function BookPageContent({ book, content }: Props) {
  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-4">
        <Suspense fallback={<ReadingBackLink />}>
          <ReadingBackLinkFromQuery />
        </Suspense>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Book Cover */}
          <BookCover title={book.title} coverImage={book.coverImage} />

          {/* Book Info */}
          <div className="flex-1 space-y-4">
            <div>
              <h1 className="text-3xl font-bold mb-2">{book.title}</h1>
              <p className="text-xl text-muted-foreground mb-4">
                by {book.author}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
                <Badge
                  variant={
                    book.status === "completed" ? "default" : "secondary"
                  }
                >
                  {book.status === "currently-reading"
                    ? "Reading"
                    : book.status === "completed"
                    ? "Completed"
                    : book.status === "want-to-read"
                    ? "Want to Read"
                    : book.status}
                </Badge>
                {book.rating && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Star
                      aria-hidden="true"
                      className="h-3 w-3 fill-current text-yellow-500"
                    />
                    {book.rating}/5
                  </Badge>
                )}
                <Badge variant="outline">{book.pages} pages</Badge>
              </div>
            </div>

            {book.description && (
              <p className="text-muted-foreground leading-relaxed">
                {book.description}
              </p>
            )}

            {/* Progress for currently reading books */}
            {book.status === "currently-reading" && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Reading Progress</span>
                  <span>{book.progress}%</span>
                </div>
                <Progress value={book.progress} className="w-full" />
                <p className="text-sm text-muted-foreground">
                  Page {book.currentPage} of {book.pages}
                </p>
              </div>
            )}

            {/* Reading dates */}
            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
              {book.startDate && (
                <div className="flex items-center gap-2">
                  <Calendar aria-hidden="true" className="h-4 w-4" />
                  <span>
                    Started:{" "}
                    <time dateTime={book.startDate}>
                      {formatBookDate(book.startDate)}
                    </time>
                  </span>
                </div>
              )}
              {book.completedDate && (
                <div className="flex items-center gap-2">
                  <Calendar aria-hidden="true" className="h-4 w-4" />
                  <span>
                    Completed:{" "}
                    <time dateTime={book.completedDate}>
                      {formatBookDate(book.completedDate)}
                    </time>
                  </span>
                </div>
              )}
              {!book.completedDate &&
                !book.startDate &&
                book.status !== "want-to-read" && (
                  <div className="text-muted-foreground">Read previously</div>
                )}
            </div>

            {/* Tags */}
            {book.tags.length > 0 && (
              <div className="space-y-2">
                <h2 className="text-sm font-medium">Tags</h2>
                <div className="flex flex-wrap gap-2">
                  {book.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* My Take Content */}
      {content && (
        <div className="prose max-w-none">
          <div dangerouslySetInnerHTML={{ __html: content }} />
        </div>
      )}
    </div>
  );
}
