import { createFileRoute } from "@tanstack/react-router";

import { z } from "zod";

import { ARRANGEMENT_VIEWS, ArrangementActions, FinalArrangements } from "@/components/arrangements";
import { WorkspacePage } from "@/components/invitation-workspace";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/arrangements")({
  validateSearch: z.object({ view: z.enum(ARRANGEMENT_VIEWS).optional().catch(undefined) }),
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: ArrangementsPage,
});

function ArrangementsPage() {
  const { id } = Route.useParams();
  const { view = "guests" } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <WorkspacePage title="Arrangements" line="Give every family a table." action={<ArrangementActions eventId={id} />} sheet={false}>
      <style>{"@page { size: A4; margin: 14mm }"}</style>
      <FinalArrangements eventId={id} view={view} onView={(next) => void navigate({ search: { view: next }, replace: true, resetScroll: false })} />
    </WorkspacePage>
  );
}
