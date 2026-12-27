import { createFileRoute } from "@tanstack/react-router";

import { GuestList } from "@/components/guest-manager";
import { DeskPageSkeleton } from "@/components/skeletons";

export const Route = createFileRoute("/_auth/invitations/$id/guests")({
  component: () => <GuestList eventId={Route.useParams().id} />,
  pendingComponent: DeskPageSkeleton,
});
