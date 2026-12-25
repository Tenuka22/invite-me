import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@invite-me/ui/beui/dropdown-menu";
import { cn } from "@invite-me/ui/lib/utils";
import { type ComponentProps, type ReactElement, type ReactNode, cloneElement } from "react";

export const Menu = DropdownMenu;

/** The button that opens the menu: a plain one, or the element in `render`. */
export function MenuTrigger({ render = <button type="button" />, children, ...props }: ComponentProps<"button"> & { render?: ReactElement<ComponentProps<"button">> }) {
  return <DropdownMenuTrigger>{cloneElement(render, props, children) as ComponentProps<typeof DropdownMenuTrigger>["children"]}</DropdownMenuTrigger>;
}

export function MenuContent({ className, align = "end", children }: { className?: string; align?: "start" | "center" | "end"; children: ReactNode }) {
  return (
    <DropdownMenuContent align={align} sideOffset={8} className={cn("min-w-56", className)}>
      {children}
    </DropdownMenuContent>
  );
}

export function MenuItem({ onClick, danger, disabled, className, children }: { onClick?: () => void; danger?: boolean; disabled?: boolean; className?: string; children: ReactNode }) {
  return (
    <DropdownMenuItem onSelect={onClick} disabled={disabled} tone={danger ? "destructive" : "default"} className={cn("min-h-11 cursor-pointer gap-3 text-body", className)}>
      {children}
    </DropdownMenuItem>
  );
}

export function MenuSeparator() {
  return <DropdownMenuSeparator />;
}
