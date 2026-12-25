import { Badge, Button, PageHeader, SearchField, Skeleton } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";

import { NotFound } from "@/components/not-found";
import { useAccount } from "@/lib/account";
import { orpc } from "@/utils/orpc";

/** The site's admin page. The server answers only the address in `ADMIN_EMAIL`; this just draws what it sends. */
export const Route = createFileRoute("/_auth/admin")({
  head: () => ({ meta: [{ title: "Admin · Invite Me" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: AdminPage,
});

const TYPES: Record<string, string> = { planner: "Planner", bride: "Bride", groom: "Groom" };
const day = (value: string | number) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

function AdminPage() {
  const account = useAccount();
  const overview = useQuery({ ...orpc.account.overview.queryOptions(), enabled: account.data?.admin === true });
  const [query, setQuery] = useState("");
  if (account.data && !account.data.admin) return <NotFound inline title="Page not found" description="There is nothing here." />;
  if (overview.isError) {
    return (
      <div className="grid justify-items-start gap-3 py-8">
        <p>We couldn't load the admin figures.</p>
        <Button variant="secondary" onClick={() => void overview.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!overview.data) return <Skeleton className="h-96 w-full" />;

  const needle = query.trim().toLowerCase();
  const users = overview.data.users.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(needle));
  const weddings = overview.data.weddings.filter((w) => `${w.names.join(" ")} ${w.owner}`.toLowerCase().includes(needle));
  const { totals } = overview.data;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <PageHeader title="Admin" description="Everyone using Invite Me and every wedding on it." className="mb-0" />
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(
          [
            ["People", totals.users],
            ["Weddings", totals.weddings],
            ["Families invited", totals.families],
            ["Replies", totals.replies],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse gap-1 rounded-lg bg-surface p-4 shadow-rest md:p-6">
            <dt className="text-body font-bold">{label}</dt>
            <dd className="font-ceremony text-display tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <SearchField label="Find a person or wedding" value={query} onValueChange={setQuery} placeholder="Name or email" />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-10 xl:grid-cols-2">
        <section aria-labelledby="admin-people" className="border-t border-border pt-5">
          <h2 id="admin-people" className="font-ceremony text-heading">People</h2>
          <ul className="mt-2 divide-y divide-border">
            {users.map((u) => (
              <li key={u.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block truncate font-bold">{u.name || "No name"}</span>
                  <span className="block truncate text-label text-text-muted">{u.email}</span>
                </span>
                <Badge tone="neutral">{(u.type && TYPES[u.type]) || "Not chosen"}</Badge>
                <span className="text-label tabular-nums">{u.weddings} {u.weddings === 1 ? "wedding" : "weddings"}</span>
                <span className="text-label text-text-muted">Joined {day(u.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="admin-weddings" className="border-t border-border pt-5">
          <h2 id="admin-weddings" className="font-ceremony text-heading">Weddings</h2>
          <ul className="mt-2 divide-y divide-border">
            {weddings.map((w) => (
              <li key={w.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                <span className="min-w-0 flex-1 basis-56">
                  <span className="block truncate font-bold">{w.names.join(" & ")}</span>
                  <span className="block truncate text-label text-text-muted">{w.owner}</span>
                </span>
                <span className="text-label">{day(w.date)}</span>
                <span className="text-label tabular-nums">
                  {w.replied} of {w.families} replied
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
