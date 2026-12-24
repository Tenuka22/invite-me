import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { PrintStudio } from "@/components/print-dialog";
import { PageHeader } from "@invite-me/ui/components";
import { BackLink } from "@/components/back-link";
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
    <div>
      <PageHeader
        title="Print or save as PDF"
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Back to invitation" />}
      />
      <PrintStudio invitationId={id} guestId={guest} />
    </div>
  );
}
