import type { AccountType } from "@invite-me/api/invites/account";
import { useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ExternalLink, LogOut } from "lucide-react";
import { useState } from "react";

import { toast } from "@invite-me/ui/components/toast";
import { Button, PageHeader, SegmentedControl, buttonStyles } from "@invite-me/ui/components";
import { authClient, clearSession } from "@/lib/auth-client";
import { GitHubMark, REPO_URL as REPO } from "@/components/github-mark";
import { AuthorNote } from "@/components/author-note";
import { useChooseAccount } from "@/components/account-choice";
import { useAccount } from "@/lib/account";
import { PersonAvatar } from "@/components/person-avatar";
import { type Theme, applyTheme, getTheme, setTheme } from "@/lib/theme";

export const Route = createFileRoute("/_auth/profile")({
  component: ProfileComponent,
});

const TYPE_OPTIONS = [
  { value: "bride", label: "Bride" },
  { value: "groom", label: "Groom" },
  { value: "planner", label: "Event planner" },
];

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match device" },
];

function ProfileComponent() {
  const { session } = Route.useRouteContext();
  const user = session.data?.user;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const account = useAccount().data;
  const choose = useChooseAccount();
  const [signingOut, setSigningOut] = useState(false);
  const [theme, setThemeState] = useState<Theme>(getTheme);

  function chooseTheme(next: Theme) {
    setThemeState(next);
    setTheme(next);
    applyTheme(next);
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await authClient.signOut();
      clearSession();
      // Nothing of this host's may be left for whoever signs in next on this device.
      queryClient.clear();
      await navigate({ to: "/login" });
    } catch (error) {
      setSigningOut(false);
      toast.error("Could not sign out", { description: error instanceof Error ? error.message : "Please try again." });
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
      <PageHeader className="lg:col-span-2 mb-0" title="Profile" description="Your account, how the app looks, and where it comes from." />

      <section aria-labelledby="account-heading" className="grid gap-5 rounded-xl bg-young p-6 md:p-10 lg:col-span-2 sm:flex sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-5 md:gap-8">
          <PersonAvatar name={user?.email || user?.name || "host"} src={user?.image} size={112} className="shrink-0" />
          <div className="min-w-0">
            <h2 id="account-heading" className="break-words font-ceremony text-[clamp(2.25rem,5vw,4rem)] leading-[0.9] tracking-[-0.025em] text-balance">
              {user?.name || "No name set"}
            </h2>
            <p className="mt-2 break-all text-body">{user?.email}</p>
          </div>
        </div>
        <Button variant="secondary" loading={signingOut} icon={<LogOut className="size-5" aria-hidden />} onClick={() => void signOut()}>
          Sign out
        </Button>
      </section>

      {account?.type ? (
        <section aria-labelledby="type-heading" className="grid content-start gap-3 border-t-[3px] border-text pt-5 lg:col-span-2">
          <h2 id="type-heading" className="font-ceremony text-display leading-none tracking-[-0.02em]">
            How you use Invite Me
          </h2>
          <p className="text-label text-text-muted">A bride or groom has one wedding. A planner has as many as they look after.</p>
          <div className="flex flex-wrap items-center gap-4">
            <SegmentedControl value={account.type} onValueChange={(value) => choose.mutate({ type: value as AccountType })} options={TYPE_OPTIONS} aria-label="Account type" />
            {account.admin ? (
              <Link to="/admin" className={buttonStyles({ variant: "secondary" })}>
                Open admin
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}

      <section aria-labelledby="appearance-heading" className="grid content-start gap-3 border-t-[3px] border-text pt-5">
        <h2 id="appearance-heading" className="font-ceremony text-display leading-none tracking-[-0.02em]">
          Appearance
        </h2>
        <p className="text-label text-text-muted">Applies to the host pages on this device. Guest invitations always use their own look.</p>
        <SegmentedControl value={theme} onValueChange={(value) => chooseTheme(value as Theme)} options={THEME_OPTIONS} aria-label="Appearance" />
      </section>

      <section aria-labelledby="about-heading" className="grid content-start gap-3 border-t-[3px] border-text pt-5">
        <h2 id="about-heading" className="font-ceremony text-display leading-none tracking-[-0.02em]">
          About
        </h2>
        <p className="text-body text-text">
          Invite Me is free software, licensed under the GNU Affero General Public License, version 3 or later. You can read, change and run the code, and share your changes under the same terms.
        </p>
        <ul className="flex flex-wrap gap-2 text-body">
          <li>
            <a className={buttonStyles({ variant: "secondary" })} href={REPO} target="_blank" rel="noreferrer">
              <GitHubMark className="size-5" /> GitHub
              <ExternalLink className="size-4" aria-hidden />
            </a>
          </li>
          <li>
            <a
              className={buttonStyles({ variant: "secondary" })}
              href={`${REPO}/issues/new/choose`}
              target="_blank"
              rel="noreferrer"
            >
              Report a problem
              <ExternalLink className="size-4" aria-hidden />
            </a>
          </li>
        </ul>
      </section>

      <AuthorNote className="border-t-[3px] border-text pt-6 lg:col-span-2" />
    </div>
  );
}
