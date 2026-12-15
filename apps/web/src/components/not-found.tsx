import { Link } from "@tanstack/react-router";

import { Moonstone, buttonStyles } from "@invite-me/ui/components";
import { Blob } from "./joy-shapes";

/** Fallback for unknown URLs. */
export function NotFound({
  title = "This page doesn't exist",
  description = "The link may be old or mistyped. If you were sent an invitation, ask the host for a fresh link.",
  inline = false,
}: {
  title?: string;
  description?: string;
  /** Inside the host app frame: no full-screen height. */
  inline?: boolean;
} = {}) {
  return (
    <div className={`grid place-items-center px-6 text-center ${inline ? "py-16" : "min-h-svh py-16"}`}>
      <div className="grid w-full max-w-md justify-items-center gap-6">
        <div className="relative grid place-items-center">
          <Blob shape="circle" className="absolute size-56 text-lilac" />
          <Moonstone size={96} rings={3} className="relative text-primary" />
        </div>
        <div className="grid gap-3">
          <h1 className="text-display font-ceremony tracking-[-0.03em] leading-[0.98] text-balance text-text">{title}</h1>
          <p className="text-pretty text-body text-text-muted">{description}</p>
        </div>
        <Link to="/" className={buttonStyles({ variant: "primary", size: "lg" })}>
          Go home
        </Link>
      </div>
    </div>
  );
}
