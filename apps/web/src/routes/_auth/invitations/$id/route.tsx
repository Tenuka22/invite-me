import { Outlet, createFileRoute, useLocation } from "@tanstack/react-router";

import { InvitationWorkspace } from "@/components/invitation-workspace";
import { prefetchInvitation } from "@/lib/prefetch";

/** Every page of one invitation shares this desk, except the card and hall editors, which take the whole window. */
export const Route = createFileRoute("/_auth/invitations/$id")({
  loader: ({ context, params }) => prefetchInvitation(context.queryClient, params.id, { parties: true, partners: true }),
  component: InvitationLayout,
});

function InvitationLayout() {
  const { id } = Route.useParams();
  const editing = useLocation({ select: (l) => /\/(edit|hall)\/?$/.test(l.pathname) });
  if (editing) return <Outlet />;
  return (
    <InvitationWorkspace key={id} id={id}>
      <Outlet />
    </InvitationWorkspace>
  );
}
