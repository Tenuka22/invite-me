import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ClipboardList, Users } from "lucide-react";
import { useRef, useState } from "react";

import { AddGuestDialog } from "@/components/add-guest-dialog";
import { AddManyDialog } from "@/components/add-many-dialog";
import { BackLink } from "@/components/back-link";
import { GuestList } from "@/components/guest-manager";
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
  const [name, setName] = useState("");
  const [addingMany, setAddingMany] = useState(false);
  const addGuestButton = useRef<HTMLButtonElement>(null);

  return (
    <div>
      <PageHeader
        className="mx-auto max-w-4xl max-md:mb-5"
        breadcrumbs={<BackLink to="/invitations/$id" params={{ id }} label="Back to invitation" />}
        title="Guests"
        description={invitation.data ? invitationTitle(invitation.data.card) : undefined}
        actions={
          <>
            <Link to="/invitations/$id/arrangements" params={{ id }} className={buttonStyles({ variant: "ghost", className: "max-md:-ml-5" })}>
              <ClipboardList className="size-5" strokeWidth={1.75} aria-hidden /> Arrangements
            </Link>
            <Button ref={addGuestButton} variant="ghost" icon={<Users className="size-5" strokeWidth={1.75} aria-hidden />} onClick={() => setAddingMany(true)}>
              Paste a list
            </Button>
          </>
        }
      />

      <div className="mx-auto max-w-4xl">
        <GuestList eventId={id} onAddFirst={(typed) => {
          setName(typed);
          setAdding(true);
        }} onAddMany={() => setAddingMany(true)} />
      </div>

      <AddManyDialog eventId={id} open={addingMany} onOpenChange={setAddingMany} />
      <AddGuestDialog eventId={id} name={name} open={adding} onOpenChange={setAdding} returnFocus={addGuestButton} />
    </div>
  );
}
