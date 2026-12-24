import { createFileRoute } from "@tanstack/react-router";

import { InvitationList } from "@/components/invitation-tile";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/invitations/")({
  loader: ({ context }) => void context.queryClient.prefetchQuery(orpc.invitations.list.queryOptions()),
  component: () => <InvitationList title="Invitations" />,
});
