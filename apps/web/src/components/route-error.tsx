import { Link } from "@tanstack/react-router";

import { Leaf } from "@/components/betel";
import { Button, buttonStyles } from "@invite-me/ui/components";

/** A request that never reached the server reads as jargon; say what the visitor can do instead. */
function friendly(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  // A browser words a lost request as "Failed to fetch", "NetworkError" or "Load failed". Any other TypeError is our own bug.
  if (/fetch|network|connection|load failed/i.test(message)) {
    return "We can't reach the server. Check your connection, then try again.";
  }
  return error instanceof TypeError || !message ? "Please try again." : message;
}

/** Route-level error boundary body: plain-language message plus a way out. */
export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <main className="grid min-h-svh place-items-center px-6 py-16 text-center">
      <div className="grid w-full max-w-md justify-items-center gap-6">
        <Leaf state="declined" className="w-32" />
        <div className="grid gap-3">
          <h1 className="text-balance font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">Something went wrong</h1>
          <p role="alert" className="text-pretty text-body text-text-muted">
            {friendly(error)}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button variant="primary" size="lg" onClick={reset}>
            Try again
          </Button>
          <Link to="/" className={buttonStyles({ variant: "secondary", size: "lg" })}>
            Go home
          </Link>
        </div>
      </div>
    </main>
  );
}
