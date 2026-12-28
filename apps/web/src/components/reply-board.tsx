import type { PartyView } from "@invite-me/api/invites/store";
import { Button } from "@invite-me/ui/components";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Plus, Send } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { Sheaf } from "@/components/betel";
import { FamilyList, ReplyCount } from "@/components/family-list";
import { guestStatus, type GuestStatus } from "@/components/guest-status";
import { useGuestShare } from "@/components/guest-share";
import { ReplyDialog } from "@/components/reply-dialog";
import { RepliesSkeleton } from "@/components/skeletons";
import { useParties } from "@/lib/use-parties";

const SHOWN_FAMILIES = 5;

/** Guests who still need a nudge: not answered, not opened, or not sent yet. */
const NUDGE_STATUSES: readonly GuestStatus[] = ["awaiting", "not-opened", "not-shared"];

/**
 * Who is coming to one invitation, on Home and on the invitation itself: the count
 * and the families, on one sheet. It reads as full with one family or a hundred.
 * `onSend` puts the families who haven't answered first, each with their link one tap away. Once the day is `past`
 * there is nobody left to ask, so it only shows who came.
 */
export function ReplyBoard({ eventId, onSend, past = false }: { eventId: string; onSend?: (party: PartyView) => void; past?: boolean }) {
  const parties = useParties(eventId);
  const share = useGuestShare(eventId);
  const [adding, setAdding] = useState(false);
  const [lifted, setLifted] = useState<string | null>(null);
  const [answering, setAnswering] = useState<string | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const active = useMemo(() => (parties.data ?? []).filter((p) => !p.revoked).sort((a, b) => (b.lastOpenedAt ?? b.createdAt) - (a.lastOpenedAt ?? a.createdAt)), [parties.data]);
  if (parties.isPending) return <RepliesSkeleton />;

  const pending = onSend && !past ? active.filter((p) => NUDGE_STATUSES.includes(guestStatus(p))) : [];
  const nudging = pending.length > 0;
  const rows = (nudging ? pending : active).slice(0, SHOWN_FAMILIES);

  return (
    <div ref={board} tabIndex={-1} className="outline-none">
      {active.length === 0 ? (
        <section aria-labelledby="board-empty" className="grid items-center gap-x-10 gap-y-6 rounded-xl bg-surface px-5 py-7 shadow-rest md:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
          <div className="flex items-center gap-5">
            <Sheaf counts={{ coming: 3, maybe: 0, declined: 0, waiting: 4 }} label="" className="w-28 shrink-0 text-border-strong md:w-36" />
            <div>
              <h2 id="board-empty" className="font-ceremony text-title">
                Who will you ask first?
              </h2>
              <p className="mt-1 max-w-[30ch] text-pretty text-label text-text-muted">Every seat is a leaf. It turns green when they say yes.</p>
            </div>
          </div>
          <Button size="lg" className="justify-self-start lg:justify-self-end" icon={<Plus className="size-5" aria-hidden />} onClick={() => setAdding(true)}>
            Add guests
          </Button>
        </section>
      ) : (
        // One sheet. The hand of betel and the list are the same families: touch one and the other answers.
        <div className="grid gap-x-12 gap-y-8 rounded-xl bg-surface px-5 py-7 shadow-rest md:px-10 md:py-10 xl:grid-cols-[5fr_6fr]">
          <section aria-label="Replies" className="self-center">
            <ReplyCount eventId={eventId} empty={null} stacked lifted={lifted} onLift={setLifted} onPick={setAnswering} />
          </section>
          <section aria-labelledby="board-families" className="grid min-w-0 content-start gap-2">
            <div className="flex items-center justify-between gap-3">
              <h2 id="board-families" className="font-ceremony text-title">
                {nudging ? "Waiting for an answer" : "Families"}
              </h2>
              <Link to="/invitations/$id/guests" params={{ id: eventId }} className="-mr-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-label font-semibold text-text-muted hover:text-text">
                {active.length > rows.length ? `All ${active.length}` : "Guest list"}
                <ChevronRight className="size-4" strokeWidth={2} aria-hidden />
              </Link>
            </div>
            <FamilyList
              parties={rows}
              lifted={lifted}
              onLift={setLifted}
              onPick={setAnswering}
              action={(party) =>
                past || party.offline || party.rsvp !== "pending" ? null : (
                  <Button variant="accent" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => (onSend ?? ((to: PartyView) => void share.send(to)))(party)}>
                    <Send className="size-5" strokeWidth={1.75} aria-hidden />
                  </Button>
                )
              }
            />
            {past ? null : (
              <div className="mt-3 border-t border-border pt-5">
                <Button className="w-full" icon={<Plus className="size-5" aria-hidden />} onClick={() => setAdding(true)}>
                  Add guests
                </Button>
              </div>
            )}
          </section>
        </div>
      )}
      <AddGuestDialog eventId={eventId} open={adding} onOpenChange={setAdding} returnFocus={board} />
      <ReplyDialog eventId={eventId} party={active.find((p) => p.id === answering) ?? null} onClose={() => setAnswering(null)} />
    </div>
  );
}
