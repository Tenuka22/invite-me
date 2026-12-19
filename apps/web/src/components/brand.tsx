import { Link } from "@tanstack/react-router";

/** The Invite Me mark: a heart with a sprig inside, as on the public site. */
export function BrandMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden className={className}>
      <path d="M12 20.4S3.8 15.6 3.8 9.2A4.6 4.6 0 0 1 12 6.6a4.6 4.6 0 0 1 8.2 2.6c0 6.4-8.2 11.2-8.2 11.2Z" />
      <path d="M12 16.2V10.4M12 13.2c-1.9 0-2.8-1.1-2.8-2.6 1.7 0 2.8.9 2.8 2.6ZM12 11.6c1.9 0 2.8-1.1 2.8-2.6-1.7 0-2.8.9-2.8 2.6Z" />
    </svg>
  );
}

export function Brand({ withName = true, size = "text-heading" }: { withName?: boolean; size?: string }) {
  return (
    <Link
      to="/"
      aria-label="Invite Me home"
      className="inline-flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      <BrandMark />
      {withName ? <span className={`font-ceremony font-semibold ${size}`}>Invite Me</span> : null}
    </Link>
  );
}
