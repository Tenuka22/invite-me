import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Printer } from "lucide-react";

import { FinalArrangements } from "@/components/arrangements";
import { BackLink } from "@/components/back-link";
import { invitationTitle } from "@/components/invitation-card";
import { Button, PageHeader } from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/arrangements")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: ArrangementsPage,
});

function ArrangementsPage() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  return (
    <div>
      <style>{"@page { size: A4; margin: 14mm }"}</style>
      <PageHeader
        breadcrumbs={
          <span className="print:hidden">
            <BackLink to="/invitations/$id/guests" params={{ id }} label="Back to guests" />
          </span>
        }
        title="Final arrangements"
        description={invitation.data ? `${invitationTitle(invitation.data.card)}. For the caterer, the hall and seating.` : undefined}
        actions={
          <Button className="print:hidden" icon={<Printer className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => window.print()}>
            Print
          </Button>
        }
      />
      <FinalArrangements eventId={id} />
    </div>
  );
}
