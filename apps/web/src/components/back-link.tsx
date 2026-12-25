import { Link, type LinkProps } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

/** A "back" link for inner pages on phones; desktop uses breadcrumbs instead. */
export function BackLink({ label = "Back", ...link }: LinkProps & { label?: string }) {
  return (
    <Link {...link} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full pr-3 font-label text-label text-text-muted hover:text-text [.flood_&]:hover:text-inherit">
      <ArrowLeft className="size-5" strokeWidth={1.75} aria-hidden />
      {label}
    </Link>
  );
}
