import { createFileRoute, redirect } from "@tanstack/react-router";

/** An invitation opens on its guests: that is what people come back for. */
export const Route = createFileRoute("/_auth/invitations/$id/")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/invitations/$id/guests", params, replace: true });
  },
});
