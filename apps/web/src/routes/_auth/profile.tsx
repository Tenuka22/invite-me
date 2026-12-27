import { Button, Input, Pager, buttonStyles, usePages } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { cn } from "@invite-me/ui/lib/utils";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { Check, ExternalLink, LogOut, Monitor, Pencil, Smartphone } from "lucide-react";
import { type CSSProperties, type FormEvent, type ReactNode, useEffect, useMemo, useState } from "react";

import { AccountSwitch } from "@/components/account-choice";
import { GitHubMark, REPO_URL as REPO } from "@/components/github-mark";
import { GoogleMark } from "@/components/google-mark";
import { relativeTime } from "@/components/guest-row";
import { invitationTitle } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { daysUntil } from "@/components/invitation-tile";
import { PersonAvatar } from "@/components/person-avatar";
import { useAccount } from "@/lib/account";
import { authClient, clearSession, refreshSession } from "@/lib/auth-client";
import { deviceName } from "@/lib/device-name";
import { LAID_OVER } from "@/lib/layout";
import { PROVIDER_NAME, PROVIDERS, type Provider, methodsQuery, signInProblem } from "@/lib/sign-in";
import { type Theme, applyTheme, getTheme, setTheme } from "@/lib/theme";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

export const Route = createFileRoute("/_auth/profile")({
  // A provider that couldn't be connected sends the host back here with the reason.
  validateSearch: (search: Record<string, unknown>): { error?: string } => ({ error: typeof search.error === "string" ? search.error : undefined }),
  component: ProfileComponent,
});

/** Cards fanned beside your name. */
const FAN = 5;

function ProfileComponent() {
  const { session } = Route.useRouteContext();
  const user = session.data?.user;
  const account = useAccount().data;
  const list = useQuery(orpc.invitations.list.queryOptions()).data;
  // The next weddings first, as on Home, so both open in the same colour.
  const cards = useMemo(() => {
    const over = (date: string) => Number(daysUntil(date) < 0);
    return [...(list ?? [])].sort((a, b) => over(a.card.date) - over(b.card.date) || a.card.date.localeCompare(b.card.date));
  }, [list]);
  const families = cards.reduce((sum, i) => sum + i.guests.total, 0);
  const first = cards[0]?.card;
  const facts = [`${cards.length} ${cards.length === 1 ? "invitation" : "invitations"}`, families > 0 ? `${families} ${families === 1 ? "family" : "families"} invited` : null].filter(Boolean).join(", ");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)]">
      <header className="flood pb-28 pt-4 transition-[--field] duration-700 md:pb-36 md:pt-8" style={{ "--field": first ? fieldFor(first.preset, first.look) : "var(--young)" } as CSSProperties}>
        <div className="grid items-center gap-8 md:grid-cols-[minmax(0,1fr)_auto] md:gap-12">
          <div className="grid min-w-0 justify-items-center gap-5 text-center md:justify-items-start md:text-left">
            <PersonAvatar name={user?.email || user?.name || "host"} src={user?.image} size={112} />
            <div className="grid w-full min-w-0 justify-items-center gap-1 md:justify-items-start">
              <Name name={user?.name ?? ""} />
              <p className="max-w-full break-all opacity-85">{user?.email}</p>
              {cards.length > 0 ? <p className="mt-2 text-label font-semibold">{facts}</p> : null}
            </div>
          </div>
          {cards.length > 0 ? <Fan cards={cards.slice(0, FAN)} /> : null}
        </div>
      </header>

      <div className={cn(LAID_OVER, "grid gap-x-14 gap-y-10 rounded-xl bg-surface px-5 py-8 shadow-rest md:px-10 md:py-10 lg:grid-cols-2")}>
        <Setting title="How the app looks" note="On this device. Invitations keep their own look.">
          <Looks />
        </Setting>
        {account?.type ? (
          <Setting title="How you use it">
            <AccountSwitch value={account.type} />
          </Setting>
        ) : null}
        <div className="lg:col-span-2">
          <Setting title="How you sign in" note="Connect both, and either one opens this account.">
            <Providers />
          </Setting>
        </div>
        <div className="lg:col-span-2">
          <Setting title="Where you're signed in">
            <Devices current={session.data?.session.token} />
          </Setting>
        </div>
      </div>

      <About />
    </div>
  );
}

function Setting({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="grid grid-cols-[minmax(0,1fr)] content-start gap-4">
      <div>
        <h2 className="font-ceremony text-title leading-tight">{title}</h2>
        {note ? <p className="mt-0.5 text-label text-text-muted">{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Your name, changed where it stands. Enter saves, Escape leaves it as it was. */
function Name({ name }: { name: string }) {
  const router = useRouter();
  const [draft, setDraft] = useState<string | null>(null);
  const save = useMutation({
    mutationFn: async (next: string) => {
      const { error } = await authClient.updateUser({ name: next });
      if (error) throw new Error(error.message);
      refreshSession();
      await router.invalidate();
    },
    onSuccess: () => {
      setDraft(null);
      toast.success("Name saved");
    },
    onError: (error) => toast.error("Couldn't save your name", { description: error.message }),
  });

  if (draft === null) {
    return (
      <h1 className="max-w-full">
        <button type="button" onClick={() => setDraft(name)} className="group flex max-w-full items-center gap-3 rounded-md outline-current outline-offset-4">
          <span className="min-w-0 text-balance break-words font-ceremony text-display-lg leading-tight tracking-[-0.02em] md:text-[3.5rem] md:leading-none">{name || "Add your name"}</span>
          <Pencil className="size-5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100" strokeWidth={1.75} aria-hidden />
          <span className="sr-only">Change your name</span>
        </button>
      </h1>
    );
  }
  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const next = draft!.trim();
    if (!next || next === name) return setDraft(null);
    save.mutate(next);
  }
  return (
    <form onSubmit={onSubmit} className="flex w-full max-w-md gap-2" onKeyDown={(event) => event.key === "Escape" && setDraft(null)}>
      <Input autoFocus aria-label="Your name" autoComplete="name" maxLength={80} enterKeyHint="done" value={draft} onValueChange={setDraft} className="min-w-0 flex-1 text-text" />
      <Button type="submit" className="h-12" loading={save.isPending}>
        Save
      </Button>
    </form>
  );
}

/** Your next weddings, held like a hand of cards. Each opens its invitation. */
function Fan({ cards }: { cards: readonly { id: string; card: Parameters<typeof invitationTitle>[0] }[] }) {
  const middle = (cards.length - 1) / 2;
  return (
    <ul className="flex justify-center md:pr-6">
      {cards.map(({ id, card }, i) => (
        <li key={id} className={cn("group w-24 transition-[translate] duration-(--duration-slow) ease-(--ease-out) hover:z-10 hover:-translate-y-4 has-[a:focus-visible]:z-10 has-[a:focus-visible]:-translate-y-4 md:w-36", i > 0 && "-ml-10 md:-ml-16")}>
          <Link
            to="/invitations/$id"
            params={{ id }}
            aria-label={`Open ${invitationTitle(card)}`}
            className="block outline-current outline-offset-4"
            style={{ rotate: `${(i - middle) * 6}deg`, translate: `0 ${Math.pow(Math.abs(i - middle), 1.6) * 9}px` }}
          >
            <InvitationThumb card={card} size="sm" className="w-full" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

const LOOKS: { value: Theme; label: string }[] = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "Match device" },
];

/** A little of the app, drawn in one of its two colourings whatever the page around it wears. */
function MiniApp({ dark, className }: { dark: boolean; className?: string }) {
  const c = dark ? { table: "#0b231a", sheet: "#174534", line: "#bccfb8", field: "#7c2530" } : { table: "#eef1e6", sheet: "#fcfdf9", line: "#50655a", field: "#d98a94" };
  return (
    <svg viewBox="0 0 120 84" preserveAspectRatio="xMidYMid slice" aria-hidden className={cn("absolute inset-0 size-full", className)}>
      <rect width="120" height="84" fill={c.table} />
      <rect width="120" height="44" fill={c.field} />
      <rect x="52" y="8" width="16" height="28" rx="1" fill="#fdf7ea" />
      <rect x="12" y="34" width="96" height="60" rx="6" fill={c.sheet} />
      <rect x="22" y="46" width="34" height="5" rx="2.5" fill={c.line} />
      <rect x="22" y="57" width="58" height="4" rx="2" fill={c.line} opacity=".45" />
      <rect x="22" y="66" width="46" height="4" rx="2" fill={c.line} opacity=".45" />
      <rect x="86" y="46" width="14" height="10" rx="3" fill="#b92d1d" />
    </svg>
  );
}

function Looks() {
  const [theme, setThemeState] = useState<Theme>(getTheme);
  function choose(next: Theme) {
    setThemeState(next);
    setTheme(next);
    applyTheme(next);
  }
  return (
    <div role="radiogroup" aria-label="How the app looks" className="grid grid-cols-3 gap-3">
      {LOOKS.map(({ value, label }) => {
        const on = theme === value;
        return (
          <label key={value} className="group grid cursor-pointer gap-2 text-center text-label font-semibold">
            <input type="radio" name="theme" value={value} checked={on} onChange={() => choose(value)} className="peer sr-only" />
            <span className={cn("relative block aspect-[10/7] overflow-hidden rounded-lg outline-2 outline-offset-2 transition-[scale,outline-color] duration-(--duration-fast) group-active:scale-[0.97] peer-focus-visible:outline-focus-ring", on ? "outline-text" : "outline-transparent group-hover:outline-border-strong")}>
              <MiniApp dark={value === "dark"} />
              {/* Half of each: the device decides. */}
              {value === "system" ? <MiniApp dark className="[clip-path:polygon(100%_0,100%_100%,0_100%)]" /> : null}
              {on ? (
                <span aria-hidden className="absolute bottom-1.5 right-1.5 grid size-6 place-items-center rounded-full bg-[#17362a] text-[#fcfdf9]">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              ) : null}
            </span>
            {label}
          </label>
        );
      })}
    </div>
  );
}

const MARKS = { google: GoogleMark, github: GitHubMark };

/** The Google and GitHub accounts that open this one. The last one can't be taken away, or nobody could get back in. */
function Providers() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { error: problem } = Route.useSearch();
  useEffect(() => {
    if (!problem) return;
    toast.error("Couldn't connect that account", { description: signInProblem(problem) });
    void navigate({ to: "/profile", search: {}, replace: true });
  }, [problem, navigate]);

  const methods = useQuery(methodsQuery).data;
  const accounts = useQuery({
    queryKey: ["sign-in-accounts"],
    queryFn: async () => {
      const { data, error } = await authClient.listAccounts();
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const connect = useMutation({
    mutationFn: async (provider: Provider) => {
      const here = `${window.location.origin}/profile`;
      // On success the browser is already leaving for the provider.
      const { error } = await authClient.linkSocial({ provider, callbackURL: here, errorCallbackURL: here });
      if (error) throw new Error(error.message);
    },
    onError: (error) => toast.error("Couldn't connect that account", { description: error.message }),
  });
  const disconnect = useMutation({
    mutationFn: async ({ id }: { id: string; provider: Provider }) => {
      const { error } = await authClient.unlinkAccount({ accountId: id });
      if (error) throw new Error(error.code === "SESSION_NOT_FRESH" ? "Sign out and in again first. It has been more than a day." : error.message);
    },
    onSuccess: async (_, { provider }) => {
      toast.success(`${PROVIDER_NAME[provider]} disconnected`);
      await queryClient.invalidateQueries({ queryKey: ["sign-in-accounts"] });
    },
    onError: (error) => toast.error("Couldn't disconnect that account", { description: error.message }),
  });

  if (accounts.isError) return <p className="text-label text-text-muted">Couldn't load your accounts. Reload the page to try again.</p>;
  const linked = accounts.data ?? [];
  return (
    <ul className="grid gap-x-10 lg:grid-cols-2">
      {PROVIDERS.filter((provider) => methods?.[provider] || linked.some((a) => a.providerId === provider)).map((provider) => {
        const Mark = MARKS[provider];
        const account = linked.find((a) => a.providerId === provider);
        const only = account !== undefined && linked.length === 1;
        return (
          <li key={provider} className="flex min-h-16 items-center gap-4 py-2">
            <Mark aria-hidden className="size-6 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{PROVIDER_NAME[provider]}</span>
              <span className="block text-label text-text-muted">{accounts.isPending ? "Checking…" : only ? "Connected. Your only one, so it stays" : account ? "Connected" : "Not connected"}</span>
            </span>
            {accounts.isPending || only ? null : account ? (
              <Button variant="secondary" aria-label={`Disconnect ${PROVIDER_NAME[provider]}`} loading={disconnect.isPending && disconnect.variables.provider === provider} onClick={() => disconnect.mutate({ id: account.id, provider })}>
                Disconnect
              </Button>
            ) : (
              <Button variant="secondary" aria-label={`Connect ${PROVIDER_NAME[provider]}`} loading={connect.isPending && connect.variables === provider} onClick={() => connect.mutate(provider)}>
                Connect
              </Button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Every browser holding your account. This one is first; the others can be ended from here. */
function Devices({ current }: { current: string | undefined }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const devices = useQuery({
    queryKey: ["devices"],
    queryFn: async () => {
      const { data, error } = await authClient.listSessions();
      if (error) throw new Error(error.message);
      return data.sort((a, b) => Number(b.token === current) - Number(a.token === current) || +new Date(b.updatedAt) - +new Date(a.updatedAt));
    },
  });
  const end = useMutation({
    mutationFn: async (token: string) => {
      const { error } = await authClient.revokeSession({ token });
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Signed out there", { description: "It can take five minutes to reach an open page." });
      await queryClient.invalidateQueries({ queryKey: ["devices"] });
    },
    onError: (error) => toast.error("Couldn't sign that one out", { description: error.message }),
  });
  const endOthers = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.revokeOtherSessions();
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      toast.success("Signed out everywhere else", { description: "It can take five minutes to reach an open page." });
      await queryClient.invalidateQueries({ queryKey: ["devices"] });
    },
    onError: (error) => toast.error("Couldn't sign the others out", { description: error.message }),
  });
  const signOut = useMutation({
    mutationFn: async () => {
      const { error } = await authClient.signOut();
      if (error) throw new Error(error.message);
      clearSession();
      await navigate({ to: "/login" });
      // Nothing of this host's may be left for whoever signs in next on this device. Cleared once the page is gone,
      // or it would ask for everything again, signed out.
      queryClient.clear();
    },
    onError: (error) => toast.error("Could not sign out", { description: error.message }),
  });
  // Signing out has to work even when the list doesn't load.
  const here = { token: current ?? "", userAgent: navigator.userAgent, updatedAt: new Date() };
  const rows = devices.data?.some((d) => d.token === current) ? devices.data : [here, ...(devices.data ?? [])];
  const pages = usePages(rows, 6);
  return (
    <div ref={pages.top} className="grid gap-4">
    <ul className="grid gap-x-10 lg:grid-cols-2">
      {pages.rows.map((device) => {
        const { name, phone } = deviceName(device.userAgent);
        const mine = device.token === here.token;
        const Icon = phone ? Smartphone : Monitor;
        return (
          <li key={device.token} className="flex min-h-16 items-center gap-4 py-2">
            <Icon className="size-6 shrink-0 text-text-muted" strokeWidth={1.5} aria-hidden />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{name}</span>
              <span className="block text-label text-text-muted">{mine ? "This device" : `Last used ${relativeTime(+new Date(device.updatedAt))}`}</span>
            </span>
            <Button
              variant="secondary"
              aria-label={mine ? undefined : `Sign out ${name}`}
              icon={mine ? <LogOut className="size-5" strokeWidth={1.75} aria-hidden /> : undefined}
              loading={mine ? signOut.isPending : end.isPending && end.variables === device.token}
              onClick={() => (mine ? signOut.mutate() : end.mutate(device.token))}
            >
              Sign out
            </Button>
          </li>
        );
      })}
    </ul>
    <div className="flex flex-wrap items-center justify-between gap-3">
      {rows.length > 2 ? (
        <Button variant="secondary" loading={endOthers.isPending} onClick={() => endOthers.mutate()}>
          Sign out everywhere else
        </Button>
      ) : null}
      <Pager {...pages.pager} noun="devices" className="flex-1" />
    </div>
    </div>
  );
}

function About() {
  const link = buttonStyles({ variant: "ghost", className: "px-3 text-text-muted hover:text-text" });
  return (
    <footer className="grid justify-items-center gap-4 px-4 pt-14 text-center">
      <p className="max-w-[28ch] text-balance font-ceremony text-heading leading-tight">Be kind to everyone, and kindness will find its way back to you.</p>
      <p className="max-w-[52ch] text-pretty text-label text-text-muted">
        Invite Me is free software, made by{" "}
        <a href="https://tenu22.dev" target="_blank" rel="noreferrer" className="font-semibold text-text underline underline-offset-4">
          Tenu22
        </a>
        . You may read, change, run and share it under the AGPL, version 3 or later.
      </p>
      <nav aria-label="About Invite Me" className="flex flex-wrap justify-center">
        <a className={link} href={REPO} target="_blank" rel="noreferrer">
          <GitHubMark className="size-5" /> Source code
        </a>
        <a className={link} href={`${REPO}/issues/new/choose`} target="_blank" rel="noreferrer">
          <ExternalLink className="size-4" strokeWidth={1.75} aria-hidden /> Report a problem
        </a>
        <Link to="/privacy" className={link}>
          Privacy
        </Link>
        <Link to="/terms" className={link}>
          Terms
        </Link>
      </nav>
    </footer>
  );
}
