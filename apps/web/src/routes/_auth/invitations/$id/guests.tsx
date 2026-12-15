import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { UserPlus } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { BackLink } from "@/components/back-link";
import { GuestList } from "@/components/guest-manager";
import { HostMeter } from "@/components/host-meter";
import { invitationTitle } from "@/components/invitation-card";
import { ActionBar, Button, PageHeader } from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/$id/guests")({
  component: GuestsPage,
});

function GuestsPage() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const [adding, setAdding] = useState(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <PageHeader
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Back to invitation" />}
        title="Guests"
        description={invitation.data ? invitationTitle(invitation.data.card) : undefined}
        actions={
          <Button ref={addGuestButton} variant="primary" className="max-md:hidden" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
            Add guest
          </Button>
        }
      />

      <div className="grid gap-6 max-md:pb-20">
        <HostMeter eventId={id} />
        <GuestList eventId={id} onAddFirst={() => setAdding(true)} />
      </div>

      <ActionBar className="md:hidden">
        <Button size="lg" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
          Add guest
        </Button>
      </ActionBar>

      <AddGuestDialog eventId={id} open={adding} onOpenChange={setAdding} returnFocus={addGuestButton} />
    </div>
  );
}
