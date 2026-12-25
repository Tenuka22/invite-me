import type { PartyView } from "@invite-me/api/invites/store";
import { Button } from "@invite-me/ui/components";
import { Link } from "@tanstack/react-router";
import { ChevronRight, Send, UserPlus } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { AddManyDialog } from "@/components/add-many-dialog";
import { Sheaf } from "@/components/betel";
import { FamilyList, ReplyCount } from "@/components/family-list";
import { guestStatus, type GuestStatus } from "@/components/guest-status";
import { useGuestShare } from "@/components/guest-share";
import { QuickAdd } from "@/components/quick-add";
import { RepliesSkeleton } from "@/components/skeletons";
import { useParties } from "@/lib/use-parties";

const SHOWN_FAMILIES = 6;

/** Guests who still need a nudge: not answered, not opened, or not sent yet. */
const NUDGE_STATUSES: readonly GuestStatus[] = ["awaiting", "not-opened", "not-shared"];

/**
 * Who is coming to one invitation, on Home and on the invitation itself: the count
 * and the families, on one sheet. It reads as full with one family or a hundred.
 * `onSend` puts the families who haven't answered first, each with their link one tap away.
 */
export function ReplyBoard({ eventId, onSend }: { eventId: string; onSend?: (party: PartyView) => void }) {
  const parties = useParties(eventId);
  const share = useGuestShare(eventId);
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [addingMany, setAddingMany] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  const active = useMemo(() => (parties.data ?? []).filter((p) => !p.revoked).sort((a, b) => (b.lastOpenedAt ?? b.createdAt) - (a.lastOpenedAt ?? a.createdAt)), [parties.data]);
  if (parties.isPending) return <RepliesSkeleton />;

  const pending = onSend ? active.filter((p) => NUDGE_STATUSES.includes(guestStatus(p))) : [];
  const nudging = pending.length > 0;
  const rows = (nudging ? pending : active).slice(0, SHOWN_FAMILIES);

  return (
    <>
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
          <QuickAdd
            bare
            eventId={eventId}
            onSend={(party) => void share.send(party)}
            onMore={(typed) => {
              setName(typed);
              setAdding(true);
            }}
          />
        </section>
      ) : (
        // One sheet: the answers on the left page, the families on the right.
        <div className="grid rounded-xl bg-surface shadow-rest lg:grid-cols-[5fr_7fr]">
          <section aria-label="Replies" className="border-border px-5 py-7 max-lg:border-b md:px-8 lg:border-r">
            <ReplyCount eventId={eventId} empty={null} stacked />
          </section>
          <section aria-labelledby="board-families" className="flex min-w-0 flex-col px-5 py-6 md:px-8">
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
              className="mt-1"
              parties={rows}
              action={
                nudging && onSend
                  ? (party) => (
                      <Button variant="accent" size="icon" aria-label={`Send ${party.displayName} their link`} onClick={() => onSend(party)}>
                        <Send className="size-5" strokeWidth={1.75} aria-hidden />
                      </Button>
                    )
                  : undefined
              }
            />
            <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-border pt-4">
              <Button ref={addButton} variant="secondary" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => {
                setName("");
                setAdding(true);
              }}>
                Add a family
              </Button>
              <Button variant="ghost" onClick={() => setAddingMany(true)}>
                Paste a list
              </Button>
            </div>
          </section>
        </div>
      )}
      <AddGuestDialog eventId={eventId} name={name} open={adding} onOpenChange={setAdding} returnFocus={addButton} />
      <AddManyDialog eventId={eventId} open={addingMany} onOpenChange={setAddingMany} />
    </>
  );
}
