import { useRender } from "@base-ui/react/use-render";
import { cn } from "@invite-me/ui/lib/utils";
import { MoreHorizontal } from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { buttonStyles } from "./button";
import { Menu, MenuContent, MenuTrigger } from "./menu";

/**
 * One item in a phone list (guests, invitations). Use this below `md` instead of Table.
 * One visible primary action, plus an overflow menu labelled with the row title. `menuItems` are
 * `MenuItem`s. Don't pass `menuItems` when the row is a link (`render`): a menu cannot sit inside a link.
 */
export function ListRow({
  leading,
  title,
  meta,
  status,
  primaryAction,
  menuItems,
  selected,
  render,
  className,
}: {
  leading?: ReactNode;
  title: string;
  meta?: ReactNode;
  status?: ReactNode;
  primaryAction?: ReactNode;
  menuItems?: ReactNode;
  selected?: boolean;
  /** Replaces the row element, e.g. `<Link to=… />`, so the whole row navigates. */
  render?: ReactElement;
  className?: string;
}) {
  const element = useRender({
    defaultTagName: "div",
    render,
    props: {
      className: cn(
        "flex min-h-16 items-center gap-3 rounded-md px-3 py-3 text-left text-text transition-colors duration-(--duration-fast) hover:bg-sunken",
        selected && "bg-primary-soft",
        className,
      ),
      children: (
        <>
          {leading ? <span className="flex size-12 shrink-0 items-center justify-center">{leading}</span> : null}
          <span className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span className="line-clamp-2 font-ceremony text-title leading-tight break-words">{title}</span>
            {meta ? <span className="text-label text-text-muted">{meta}</span> : null}
            {status ? <span className="mt-1 flex">{status}</span> : null}
          </span>
          {primaryAction ? <span className="shrink-0">{primaryAction}</span> : null}
          {menuItems ? (
            <Menu>
              <MenuTrigger className={buttonStyles({ variant: "ghost", size: "icon" })} aria-label={`More actions for ${title}`}>
                <MoreHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
              </MenuTrigger>
              <MenuContent>{menuItems}</MenuContent>
            </Menu>
          ) : null}
        </>
      ),
    },
  });
  return element;
}
