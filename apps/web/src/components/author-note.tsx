import { cn } from "@invite-me/ui/lib/utils";

/** A few words from the person who made Invite Me. */
export function AuthorNote({ className }: { className?: string }) {
  return (
    <figure className={cn("grid justify-items-start gap-5", className)}>
      <blockquote className="grid gap-4">
        <p className="max-w-[24ch] text-balance font-ceremony text-[clamp(1.875rem,4vw,3.25rem)] leading-[0.98] tracking-[-0.02em]">
          Be kind to everyone, and kindness will find its way back to you.
        </p>
        <p className="max-w-[44ch] text-pretty text-lead text-text-muted">No need to buy me a coffee. Just keep me in your good wishes.</p>
      </blockquote>
      <figcaption className="text-body font-bold"><a href="https://github.com/Tenuka22" target="_blank" rel="noreferrer" className="underline underline-offset-4">Tenu22</a>, who made Invite Me</figcaption>
    </figure>
  );
}
