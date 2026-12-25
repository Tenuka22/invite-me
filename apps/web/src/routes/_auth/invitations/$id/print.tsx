import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PrintStudio } from "@/components/print-dialog";
import { WorkspacePage } from "@/components/invitation-workspace";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/print")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  validateSearch: z.object({ guest: z.string().optional() }),
  component: PrintPage,
});

function PrintPage() {
  const { id } = Route.useParams();
  const { guest } = Route.useSearch();

  return (
    <WorkspacePage title="Print or save as PDF">
      <PrintStudio invitationId={id} guestId={guest} />
    </WorkspacePage>
  );
}
