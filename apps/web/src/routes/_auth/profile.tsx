import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ExternalLink, LogOut } from "lucide-react";
import { useState } from "react";

import { toast } from "@invite-me/ui/components/toast";
import { Button, PageHeader, SegmentedControl } from "@invite-me/ui/components";
import { authClient, clearSession } from "@/lib/auth-client";
import { type Theme, applyTheme, getTheme, setTheme } from "@/lib/theme";

const REPO = "https://github.com/Tenuka22/invite-me";

export const Route = createFileRoute("/_auth/profile")({
  component: ProfileComponent,
});

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match device" },
];

function initialsOf(name: string | null | undefined, email: string | undefined) {
  const source = name?.trim() || email?.split("@")[0] || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? (parts[0]?.[0] ?? "") + (parts[parts.length - 1]?.[0] ?? "") : source.slice(0, 2);
  return letters.toUpperCase();
}

function ProfileComponent() {
  const { session } = Route.useRouteContext();
  const user = session.data?.user;
  const navigate = useNavigate();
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
      await navigate({ to: "/login" });
    } catch (error) {
      setSigningOut(false);
      toast.error("Could not sign out", { description: error instanceof Error ? error.message : "Please try again." });
    }
  }

  return (
    <div className="grid max-w-2xl gap-8">
      <PageHeader title="Profile" description="Your account, how the app looks, and where it comes from." />

      <section aria-labelledby="account-heading" className="grid gap-5 rounded-xl border border-border bg-surface-raised p-5 sm:flex sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-full bg-primary-soft font-ceremony text-title text-primary">
            {initialsOf(user?.name, user?.email)}
          </span>
          <div className="min-w-0">
            <h2 id="account-heading" className="break-words text-title font-ceremony text-text">
              {user?.name || "No name set"}
            </h2>
            <p className="break-all text-label text-text-muted">{user?.email}</p>
          </div>
        </div>
        <Button variant="secondary" loading={signingOut} icon={<LogOut className="size-5" aria-hidden />} onClick={() => void signOut()}>
          Sign out
        </Button>
      </section>

      <section aria-labelledby="appearance-heading" className="grid gap-3">
        <h2 id="appearance-heading" className="text-title font-ceremony text-text">
          Appearance
        </h2>
        <p className="text-label text-text-muted">Applies to the host pages on this device. Guest invitations always use their own look.</p>
        <SegmentedControl value={theme} onValueChange={(value) => chooseTheme(value as Theme)} options={THEME_OPTIONS} aria-label="Appearance" />
      </section>

      <section aria-labelledby="language-heading" className="grid gap-3">
        <h2 id="language-heading" className="text-title font-ceremony text-text">
          Language
        </h2>
        <p className="text-body text-text">English</p>
        <p className="text-label text-text-muted">Sinhala is coming soon.</p>
      </section>

      <section aria-labelledby="about-heading" className="grid gap-3">
        <h2 id="about-heading" className="text-title font-ceremony text-text">
          About
        </h2>
        <p className="text-body text-text-muted">
          Invite Me is free software, licensed under the GNU Affero General Public License, version 3 or later. You can read, change and run the code, and share your changes under the same terms.
        </p>
        <ul className="grid gap-2 text-body">
          <li>
            <a className="inline-flex items-center gap-1.5 rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring" href={REPO} target="_blank" rel="noreferrer">
              Source code
              <ExternalLink className="size-4" aria-hidden />
            </a>
          </li>
          <li>
            <a
              className="inline-flex items-center gap-1.5 rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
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
    </div>
  );
}
