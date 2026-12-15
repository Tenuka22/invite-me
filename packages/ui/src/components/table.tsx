import { cn } from "@invite-me/ui/lib/utils";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

export type TableSort = "ascending" | "descending" | "none";

/**
 * A semantic data table for desktop and tablet. Below `md`, use ListRow instead: a table squeezed onto a
 * phone loses its meaning. The wrapper scrolls horizontally on its own; the page never does.
 * `density="compact"` makes rows 44px for dense desktop lists.
 */
export function Table({
  density = "default",
  className,
  children,
  ...props
}: ComponentProps<"table"> & { density?: "default" | "compact" }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border bg-surface">
      <table {...props} data-density={density} className={cn("w-full min-w-max border-collapse text-left text-body", className)}>
        {children}
      </table>
    </div>
  );
}

export function TableHeader(props: ComponentProps<"thead">) {
  return <thead {...props} className={cn("bg-sunken text-label text-text-muted", props.className)} />;
}

export function TableBody(props: ComponentProps<"tbody">) {
  return <tbody {...props} />;
}

export function TableRow({ selected, className, ...props }: ComponentProps<"tr"> & { selected?: boolean }) {
  return (
    <tr
      {...props}
      data-selected={selected || undefined}
      aria-selected={selected || undefined}
      className={cn(
        "h-[52px] border-t border-border transition-colors duration-(--duration-fast) hover:bg-sunken",
        "[[data-density=compact]_&]:h-11",
        selected && "bg-primary-soft hover:bg-primary-soft",
        className,
      )}
    />
  );
}

/** Column header. Pass `sortable` with `sort` and `onSort` for a sort control that announces its state. */
export function TableHead({
  sortable,
  sort = "none",
  onSort,
  numeric,
  className,
  children,
  ...props
}: ComponentProps<"th"> & { sortable?: boolean; sort?: TableSort; onSort?: () => void; numeric?: boolean }) {
  const Icon = sort === "ascending" ? ArrowUp : sort === "descending" ? ArrowDown : ArrowUpDown;
  return (
    <th
      {...props}
      aria-sort={sortable ? sort : undefined}
      className={cn(
        "sticky top-0 z-(--z-sticky) bg-sunken px-4 py-2.5 font-medium whitespace-nowrap",
        numeric && "text-right",
        className,
      )}
    >
      {sortable ? (
        <button
          type="button"
          onClick={onSort}
          className={cn(
            "inline-flex min-h-11 items-center gap-1.5 rounded-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring",
            numeric && "flex-row-reverse",
            sort !== "none" ? "text-text" : "hover:text-text",
          )}
        >
          {children}
          <Icon className="size-4" strokeWidth={1.75} aria-hidden />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

/** A data cell. `numeric` right-aligns and sets figures in the departures-board face, for counts and amounts. */
export function TableCell({ numeric, className, ...props }: ComponentProps<"td"> & { numeric?: boolean }) {
  return <td {...props} className={cn("px-4 py-3 align-middle text-text", numeric && "text-right tabular-nums", className)} />;
}

/** Shown in place of rows when a table has nothing to list. Give it a `colSpan` equal to the column count. */
export function TableEmpty({ colSpan, children }: { colSpan: number; children: ReactNode }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-label text-text-muted">
        {children}
      </td>
    </tr>
  );
}

/** Placeholder rows while data loads. Hidden from assistive tech; pair with an `aria-busy` region. */
export function TableSkeleton({ rows = 5, columns }: { rows?: number; columns: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden className="h-[52px] border-t border-border">
          {Array.from({ length: columns }, (_, c) => (
            <td key={c} className="px-4 py-3">
              <span className="sk block h-4 rounded-sm" style={{ width: `${60 + ((r + c) % 3) * 15}%` }} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}
