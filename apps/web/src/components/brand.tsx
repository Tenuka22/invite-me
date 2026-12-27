import { Link } from "@tanstack/react-router";

import { BrandMark } from "@/components/betel";

export function Brand({ withName = true, size = "text-heading" }: { withName?: boolean; size?: string }) {
  return (
    <Link
      to="/"
      aria-label="Invite Me home"
      className="inline-flex min-h-11 items-center gap-2.5 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      <BrandMark tile />
      {withName ? <span className={`font-ceremony font-semibold ${size}`}>Invite Me</span> : null}
    </Link>
  );
}
