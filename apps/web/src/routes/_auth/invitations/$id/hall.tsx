import { occasionOf } from "@invite-me/api/invites/card";
import { Button, EmptyState } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { HallEditor } from "@/components/hall-editor";
import { useFullScreen } from "@/components/host-shell";
import { DeskPageSkeleton, HallEditorSkeleton } from "@/components/skeletons";
import { prefetchInvitation } from "@/lib/prefetch";
import { useParties } from "@/lib/use-parties";
import { useHall, useHallChanges } from "@/lib/use-tables";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/hall")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: HallPage,
  pendingComponent: DeskPageSkeleton,
});

function HallPage() {
  const { id } = Route.useParams();
  useFullScreen();
  const hall = useHall(id);
  const parties = useParties(id);
  const changes = useHallChanges(id);
  const card = useQuery(orpc.invitations.get.queryOptions({ input: { id } })).data?.card;
  if ((hall.isError && !hall.data) || (parties.isError && !parties.data)) {
    return (
      <EmptyState
        title="Couldn't load the hall"
        description="Check your connection and try again."
        action={
          <Button
            variant="secondary"
            onClick={() => {
              void hall.refetch();
              void parties.refetch();
            }}
          >
            Try again
          </Button>
        }
      />
    );
  }
  if (!hall.data || !parties.data) return <HallEditorSkeleton />;
  return <HallEditor key={id} eventId={id} hall={hall.data} parties={parties.data} wedding={!card || occasionOf(card) === "wedding"} changes={changes} />;
}
