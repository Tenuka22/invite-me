import type { PartyView } from "@invite-me/api/invites/store";
import { Button } from "@invite-me/ui/components";
import { Link } from "@tanstack/react-router";
import { Send, UserPlus, Users } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { AddManyDialog } from "@/components/add-many-dialog";
import { FamilyList, NoReplies, ReplyCount } from "@/components/family-list";
import { guestStatus, type GuestStatus } from "@/components/guest-status";
import { RepliesSkeleton } from "@/components/skeletons";
import { TagEntry } from "@/components/tag-game/tag-entry";
import { useParties } from "@/lib/use-parties";

const SHOWN_FAMILIES = 6;

/** Guests who still need a nudge: not answered, not opened, or not sent yet. */
const NUDGE_STATUSES: readonly GuestStatus[] = ["awaiting", "not-opened", "not-shared"];

/**
 * Who is coming to one invitation, on Home and on the invitation itself: the count on a young-leaf
 * field, then the families and the game of tag. It reads as full with one family or a hundred.
 * `onSend` puts the families who haven't answered first, each with their link one tap away.
 * `primary` marks "Add your first family" as the screen's one areca action.
 */
export function ReplyBoard({ eventId, onSend, primary = false }: { eventId: string; onSend?: (party: PartyView) => void; primary?: boolean }) {
  const parties = useParties(eventId);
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
        <div className="rounded-xl bg-surface px-5 py-8 shadow-rest md:px-10">
          <ReplyCount
            eventId={eventId}
            empty={
              <NoReplies>
                <Button ref={addButton} variant={primary ? "primary" : "secondary"} icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
                  Add your first family
                </Button>
              </NoReplies>
            }
          />
        </div>
      ) : (
        <div className="grid gap-5">
          <section aria-label="Replies" className="rounded-xl bg-surface px-5 py-7 shadow-rest md:px-10">
            <ReplyCount eventId={eventId} empty={null} />
          </section>
          <div className="grid items-start gap-5 lg:grid-cols-[7fr_5fr]">
            <section aria-labelledby="board-families" className="rounded-xl bg-surface p-5 shadow-rest md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 id="board-families" className="font-ceremony text-title">
                  {nudging ? "Needs a nudge" : "Families"}
                </h2>
                <div className="flex flex-wrap gap-2">
                  <Button ref={addButton} variant="secondary" size="compact" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
                    Add a family
                  </Button>
                  <Button variant="secondary" size="compact" icon={<Users className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAddingMany(true)}>
                    Paste a list
                  </Button>
                </div>
              </div>
              <FamilyList
                className="mt-3"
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
              <Link to="/invitations/$id/guests" params={{ id: eventId }} className="inline-flex min-h-11 items-center font-semibold underline">
                {active.length > rows.length ? `See all ${active.length} families` : "Open the guest list"}
              </Link>
            </section>
            <TagEntry eventId={eventId} />
          </div>
        </div>
      )}
      <AddGuestDialog eventId={eventId} open={adding} onOpenChange={setAdding} returnFocus={addButton} />
      <AddManyDialog eventId={eventId} open={addingMany} onOpenChange={setAddingMany} />
    </>
  );
}
