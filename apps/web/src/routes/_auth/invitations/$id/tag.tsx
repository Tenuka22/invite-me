import { Button, EmptyState } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Navigate } from "@tanstack/react-router";
import { RotateCw } from "lucide-react";

import { invitationTitle } from "@/components/invitation-card";
import { WorkspacePage } from "@/components/workspace-frame";
import { DeskPageSkeleton, TagGameSkeleton } from "@/components/skeletons";
import { TagGame } from "@/components/tag-game/tag-game";
import { useCouple, useOccasion } from "@/lib/guest-labels";
import { useParties } from "@/lib/use-parties";
import { orpc } from "@/utils/orpc";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/tag")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true, partners: true }),
  component: TagPage,
  pendingComponent: DeskPageSkeleton,
});

function TagPage() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const couple = useCouple(id);
  const occasion = useOccasion(id);
  const parties = useParties(id);
  const failed = (invitation.isError && !invitation.data) || (parties.isError && !parties.data);

  // The game is between the bride's side and the groom's, so a birthday has none.
  if (occasion === "birthday") return <Navigate to="/invitations/$id/guests" params={{ id }} replace />;

  return (
    <WorkspacePage title="Family tag" sheet={false}>
      {failed ? (
        <EmptyState
          title="Couldn't load the game"
          description="Check your connection and try again."
          action={
            <Button
              variant="secondary"
              icon={<RotateCw className="size-5" aria-hidden />}
              onClick={() => {
                void invitation.refetch();
                void parties.refetch();
              }}
            >
              Retry
            </Button>
          }
        />
      ) : invitation.data && couple && parties.data ? (
        <TagGame key={id} eventId={id} couple={couple} title={invitationTitle(invitation.data.card)} parties={parties.data} />
      ) : (
        <TagGameSkeleton />
      )}
    </WorkspacePage>
  );
}
