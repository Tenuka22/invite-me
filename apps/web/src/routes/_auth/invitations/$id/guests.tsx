import { createFileRoute } from "@tanstack/react-router";

import { GuestList } from "@/components/guest-manager";

export const Route = createFileRoute("/_auth/invitations/$id/guests")({
  component: () => <GuestList eventId={Route.useParams().id} />,
});
