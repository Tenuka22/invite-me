import { Link } from "@tanstack/react-router";

import { buttonStyles } from "@invite-me/ui/components";

import { Leaf } from "@/components/betel";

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
        <Leaf state="waiting" className="w-32" />
        <div className="grid gap-3">
          <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">{title}</h1>
          <p className="text-pretty text-body text-text-muted">{description}</p>
        </div>
        <Link to="/" className={buttonStyles({ variant: "primary", size: "lg" })}>
          Go home
        </Link>
      </div>
    </div>
  );
}
