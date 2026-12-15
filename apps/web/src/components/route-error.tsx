import { Link } from "@tanstack/react-router";
import { HeartBurst } from "trazo-stickers";

import { Button, buttonStyles } from "@invite-me/ui/components";

/** A request that never reached the server reads as jargon; say what the visitor can do instead. */
function friendly(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  if (error instanceof TypeError || /fetch|network|connection/i.test(message)) {
    return "We can't reach the server. Check your connection, then try again.";
  }
  return message || "Please try again.";
}

/** Route-level error boundary body: plain-language message plus a way out. */
export function RouteError({ error, reset }: { error: unknown; reset: () => void }) {
  return (
    <main className="grid min-h-svh place-items-center px-6 py-16 text-center">
      <div className="grid w-full max-w-md justify-items-center gap-6">
        <HeartBurst size={96} color="var(--tomato)" rotate={-8} aria-hidden />
        <div className="grid gap-3">
          <h1 className="text-display font-ceremony tracking-[-0.03em] leading-[0.98] text-balance text-text">Something went wrong</h1>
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
