import { Pagination as BePagination } from "@invite-me/ui/beui/pagination";
import { cn } from "@invite-me/ui/lib/utils";
import { type RefObject, useRef, useState } from "react";

/**
 * Cuts a list into pages. `key` is whatever decides which rows there are (a search, a filter, a sort): when it changes,
 * the list starts again from its first page. Put `top` on the list, so a new page is read from its beginning.
 */
export function usePages<T>(rows: readonly T[], size: number, key = "") {
  const [at, setAt] = useState({ key, page: 1 });
  const top = useRef<HTMLDivElement>(null);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  // Rows can go while their page is open, when a guest is removed.
  const page = at.key === key ? Math.min(at.page, pages) : 1;
  return {
    rows: rows.slice((page - 1) * size, page * size),
    top,
    pager: {
      page,
      pages,
      total: rows.length,
      size,
      top,
      onPage: (next: number) => setAt({ key, page: next }),
    },
  };
}

type PagerProps = { page: number; pages: number; total: number; size: number; top: RefObject<HTMLElement | null>; onPage: (page: number) => void; /** What the rows are, for "1 to 25 of 140 guests". */ noun?: string; className?: string };

/** Which rows are shown, out of how many, and the way to the others. Nothing at all when they fit on one page. */
export function Pager({ page, pages, total, size, top, onPage, noun, className }: PagerProps) {
  if (pages <= 1) return null;
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-1 max-sm:justify-center", className)}>
      <p aria-live="polite" className="text-label tabular-nums text-text-muted">
        {(page - 1) * size + 1} to {Math.min(page * size, total)} of {total}
        {noun ? ` ${noun}` : ""}
      </p>
      <BePagination
        page={page}
        totalPages={pages}
        onPageChange={(next) => {
          onPage(next);
          const list = top.current;
          // Only when the start of the list has gone past the top of the window.
          if (list && list.getBoundingClientRect().top < 0) list.scrollIntoView({ block: "start" });
        }}
      />
    </div>
  );
}
