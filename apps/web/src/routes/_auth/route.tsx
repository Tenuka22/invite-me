import { useEffect } from "react";
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";

import { ChooseAccount } from "@/components/account-choice";
import { HostShell } from "@/components/host-shell";
import { PageSkeleton } from "@/components/skeletons";
import { useAccount } from "@/lib/account";
import { setUserProperties } from "@/lib/analytics";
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
  const type = account.data?.type ?? null;
  const admin = account.data?.admin === true;
  useEffect(() => {
    if (account.data) setUserProperties({ account_type: type, is_admin: admin });
  }, [account.data, type, admin]);
  return (
    <HostShell>
      {account.isError || account.data?.type ? <Outlet /> : account.data ? <ChooseAccount /> : <PageSkeleton />}
    </HostShell>
  );
}
