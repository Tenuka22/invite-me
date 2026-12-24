import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ClipboardList, UserPlus, Users } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { AddManyDialog } from "@/components/add-many-dialog";
import { BackLink } from "@/components/back-link";
import { GuestList } from "@/components/guest-manager";
import { ReplyStrip } from "@/components/family-list";
import { invitationTitle } from "@/components/invitation-card";
import { Button, PageHeader, buttonStyles } from "@invite-me/ui/components";
import { orpc } from "@/utils/orpc";
import { prefetchInvitation } from "@/lib/prefetch";

export const Route = createFileRoute("/_auth/invitations/$id/guests")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true }),
  component: GuestsPage,
});

function GuestsPage() {
  const { id } = Route.useParams();
  const invitation = useQuery(orpc.invitations.get.queryOptions({ input: { id } }));
  const [adding, setAdding] = useState(false);
  const [addingMany, setAddingMany] = useState(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <PageHeader
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Back to invitation" />}
        title="Guests"
        description={invitation.data ? invitationTitle(invitation.data.card) : undefined}
        actions={
          <>
            <Link to="/invitations/$id/arrangements" params={{ id }} className={buttonStyles({ variant: "ghost" })}>
              <ClipboardList className="size-5" strokeWidth={1.75} aria-hidden /> Final arrangements
            </Link>
            <Button variant="secondary" icon={<Users className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAddingMany(true)}>
              Add many
            </Button>
            <Button ref={addGuestButton} variant="primary" icon={<UserPlus className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAdding(true)}>
              Add guest
            </Button>
          </>
        }
      />

      <div className="grid gap-10">
        <ReplyStrip eventId={id} />
        <GuestList eventId={id} onAddFirst={() => setAdding(true)} onAddMany={() => setAddingMany(true)} />
      </div>

      <AddManyDialog eventId={id} open={addingMany} onOpenChange={setAddingMany} />
      <AddGuestDialog eventId={id} open={adding} onOpenChange={setAdding} returnFocus={addGuestButton} />
    </div>
  );
}
