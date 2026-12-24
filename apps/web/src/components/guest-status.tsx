import type { PartyView } from "@invite-me/api/invites/store";
import { ChevronDown, Info, Link2Off } from "lucide-react";

import { Leaf, type LeafState } from "@/components/betel";
import { Popover, PopoverContent, PopoverTrigger } from "@invite-me/ui/components";
import { cn } from "@invite-me/ui/lib/utils";

/**
 * One status per guest party, mutually exclusive, derived from what the API tracks:
 * `revoked`, `rsvp`, `offline` (invited in person), `opens` (link opened at least once) and `shared` (host copied or
 * shared the link). An opened link wins over "not shared": the guest clearly has the link. A guest invited in person
 * is waiting on the host to record an answer, never on a link.
 */
export type GuestStatus = "confirmed" | "maybe" | "declined" | "awaiting" | "not-opened" | "not-shared" | "in-person" | "revoked";

export const STATUS_ORDER: readonly GuestStatus[] = ["confirmed", "maybe", "declined", "awaiting", "not-opened", "not-shared", "in-person"];

/** `leaf` is how the status is drawn; a link that is off has no leaf. */
export const STATUS: Record<GuestStatus, { label: string; leaf: LeafState | null; meaning: string }> = {
  confirmed: { label: "Coming", leaf: "coming", meaning: "They said yes, and how many are coming." },
  maybe: { label: "Maybe", leaf: "maybe", meaning: "They said they might come." },
  declined: { label: "Can't come", leaf: "declined", meaning: "They said they can't come." },
  awaiting: { label: "Opened, no reply", leaf: "waiting", meaning: "They opened the invitation but have not answered yet." },
  "not-opened": { label: "Not opened", leaf: "waiting", meaning: "You shared the link, but they have not opened it yet." },
  "not-shared": { label: "Not sent", leaf: "waiting", meaning: "You have not copied or shared their link yet, and it has not been opened." },
  "in-person": { label: "Invited in person", leaf: "waiting", meaning: "You invited them yourself. When they tell you their answer, record it here." },
  revoked: { label: "Link turned off", leaf: null, meaning: "Their link no longer works." },
};

export function guestStatus(party: PartyView): GuestStatus {
  if (party.revoked) return "revoked";
  if (party.rsvp === "yes") return "confirmed";
  if (party.rsvp === "maybe") return "maybe";
  if (party.rsvp === "no") return "declined";
  if (party.offline) return "in-person";
  if (party.opens > 0) return "awaiting";
  return party.shared ? "not-opened" : "not-shared";
}

export function StatusBadge({ status }: { status: GuestStatus }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap align-middle text-label font-bold text-text">
      {s.leaf ? <Leaf state={s.leaf} className="h-6 w-5 shrink-0" /> : <Link2Off className="size-4 shrink-0 text-danger" strokeWidth={2} aria-hidden />}
      {s.label}
    </span>
  );
}

/** The answer as a button: opens the place to record it. */
export function StatusButton({ party, onClick, className }: { party: PartyView; onClick: () => void; className?: string }) {
  const status = guestStatus(party);
  if (status === "revoked") return <StatusBadge status={status} />;
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={onClick}
      aria-label={`${STATUS[status].label}. Record the answer for ${party.displayName}`}
      className={cn("inline-flex min-h-11 items-center gap-1 rounded-md pr-1.5 text-left outline-none transition-colors duration-(--duration-fast) hover:bg-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring", className)}
    >
      <StatusBadge status={status} />
      <ChevronDown className="size-4 shrink-0 text-text-muted" strokeWidth={2} aria-hidden />
    </button>
  );
}

/** Touch-friendly definitions: a popover opened by tap, not a hover tooltip. */
export function StatusHelp() {
  return (
    <Popover>
      <PopoverTrigger className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 font-medium text-text-muted outline-none hover:text-text">
        <Info className="size-5" aria-hidden />
        What do these mean?
      </PopoverTrigger>
      <PopoverContent title="Guest statuses" align="start" className="w-[min(calc(100vw-2rem),26rem)]">
        <dl className="grid gap-3">
          {STATUS_ORDER.map((key) => (
            <div key={key} className="grid justify-items-start gap-1">
              <dt>
                <StatusBadge status={key} />
              </dt>
              <dd className="text-label text-text-muted">{STATUS[key].meaning}</dd>
            </div>
          ))}
        </dl>
      </PopoverContent>
    </Popover>
  );
}
