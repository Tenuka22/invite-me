import { createFileRoute } from "@tanstack/react-router";

import { FinalArrangements } from "@/components/arrangements";
import { WorkspacePage } from "@/components/invitation-workspace";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/arrangements")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: ArrangementsPage,
});

function ArrangementsPage() {
  const { id } = Route.useParams();
  return (
    <WorkspacePage title="Arrangements" line="Make your tables first. Guests you add are given a seat.">
      <style>{"@page { size: A4; margin: 14mm }"}</style>
      <FinalArrangements eventId={id} />
    </WorkspacePage>
  );
}
