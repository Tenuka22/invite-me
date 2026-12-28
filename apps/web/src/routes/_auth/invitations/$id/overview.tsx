import type { Place } from "@invite-me/api/invites/partners";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { useGuestShare } from "@/components/guest-share";
import { invitationDate, invitationTitle } from "@/components/invitation-card";
import { daysLabel, daysUntil, venueLine } from "@/components/invitation-tile";
import { WorkspacePage } from "@/components/workspace-frame";
import { PartnerDialog } from "@/components/partner-dialog";
import { ReplyBoard } from "@/components/reply-board";
import { DeskPageSkeleton, Line } from "@/components/skeletons";
import { TagEntry } from "@/components/tag-game/tag-entry";
import { TogetherPanel } from "@/components/together-panel";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/overview")({
  component: Overview,
  pendingComponent: DeskPageSkeleton,
});

function Overview() {
  const { id } = Route.useParams();
  const card = useQuery(orpc.invitations.get.queryOptions({ input: { id } })).data?.card;
  const share = useGuestShare(id);
  const [sharing, setSharing] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  return (
    <WorkspacePage sheet={false} title={card ? daysLabel(card.date) : <Line className="w-56" />} line={card ? [invitationDate(card), venueLine(card)].filter(Boolean).join(", ") : <Line className="w-72" />}>
      <div className="grid gap-4">
        <ReplyBoard eventId={id} onSend={(party) => void share.send(party)} past={card !== undefined && daysUntil(card.date) < 0} />
        <div className="grid gap-4 xl:has-[>:nth-child(2)]:grid-cols-2">
          <TogetherPanel eventId={id} onInvite={(next) => {
              setPlace(next);
              setSharing(true);
            }} />
          <TagEntry eventId={id} />
        </div>
      </div>
      {card ? <PartnerDialog eventId={id} title={invitationTitle(card)} ask={place} open={sharing} onOpenChange={setSharing} /> : null}
    </WorkspacePage>
  );
}
