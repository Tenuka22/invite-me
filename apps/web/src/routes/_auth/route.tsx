import { Outlet, createFileRoute, redirect, useRouterState } from "@tanstack/react-router";

import { ChooseAccount } from "@/components/account-choice";
import { HostShell } from "@/components/host-shell";
import { PageSkeleton } from "@/components/skeletons";
import { useAccount } from "@/lib/account";
import { getSession } from "@/lib/auth-client";

export const Route = createFileRoute("/_auth")({
  ssr: false,
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: AuthLayout,
  pendingComponent: () => (
    <HostShell>
      <PageSkeleton />
    </HostShell>
  ),
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session.data) {
      throw redirect({
        to: "/login",
        search: { next: location.href },
      });
    }
    return { session };
  },
});

function AuthLayout() {
  const account = useAccount();
  // An invite link says who you are by itself, so it opens before the question.
  const joining = useRouterState({ select: (s) => s.location.pathname.startsWith("/join/") });
  return (
    <HostShell>
      {joining || account.isError || account.data?.type ? <Outlet /> : account.data ? <ChooseAccount /> : <PageSkeleton />}
    </HostShell>
  );
}
