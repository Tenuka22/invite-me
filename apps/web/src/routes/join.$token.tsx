import { parseLinkToken } from "@invite-me/api/invites/token";
import { Button, buttonStyles, Skeleton } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { Leaf } from "@/components/betel";
import { invitationDate } from "@/components/invitation-card";
import { InvitationThumb } from "@/components/invitation-thumb";
import { venueLine } from "@/components/invitation-tile";
import { HostShell } from "@/components/host-shell";
import { NotFound } from "@/components/not-found";
import { privateLinkHead } from "@/lib/seo";
import { loadVisitor } from "@/lib/visitor";
import { getSession } from "@/lib/auth-client";
import { fieldFor } from "@/presets/thumbs";
import { orpc } from "@/utils/orpc";

/**
 * Where an invite link leads, open to anyone holding it: it shows who is asking and as what before any
 * sign-in. Opening it changes nothing; pressing the button does.
 */
export const Route = createFileRoute("/join/$token")({
  ssr: false,
  head: () => {
    const head = privateLinkHead("Join a wedding · Invite Me", "You've been asked to look after a wedding invitation.");
    return { meta: [...head.meta, { name: "referrer", content: "no-referrer" }] };
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  beforeLoad: loadVisitor,
  component: JoinPage,
});

function JoinPage() {
  const { token } = Route.useParams();
  const link = parseLinkToken(token);
  // Asked of the server, not the cookie hint: just after signing in, only the session knows.
  const session = useQuery({ queryKey: ["session", "join"], queryFn: () => getSession(), staleTime: 0 });
  const signedIn = session.data ? Boolean(session.data.data) : null;
  return (
    <HostShell signedIn={signedIn === true} bleed>
      {link ? <Join eventId={link.id} secret={link.secret} token={token} signedIn={signedIn} /> : <ClosedLink />}
    </HostShell>
  );
}

/** Set by "Yes, join" before signing in, so coming back from sign-in finishes the job without asking twice. */
const agreedKey = (eventId: string) => `invite-me-join:${eventId}`;

function ClosedLink() {
  return (
    <div className="px-(--gutter) pt-[calc(var(--header-h)+2rem)]">
      <NotFound inline title="This link doesn't work any more" description="It has expired, or someone already used it. Ask for a new one." />
    </div>
  );
}

const titleCase = (text: string) => text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

function Join({ eventId, secret, token, signedIn }: { eventId: string; secret: string; token: string; signedIn: boolean | null }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const offer = useQuery({ ...orpc.partners.readLink.queryOptions({ input: { eventId, secret } }), staleTime: Number.POSITIVE_INFINITY });
  const join = useMutation(
    orpc.partners.join.mutationOptions({
      onSuccess: async () => {
        toast.success("You're in", { description: "You can edit the card and the guest list now." });
        await queryClient.invalidateQueries({ queryKey: orpc.account.key() });
        await queryClient.invalidateQueries({ queryKey: orpc.partners.key() });
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        await navigate({ to: "/invitations/$id", params: { id: eventId }, replace: true });
      },
      onError: (error) => toast.error("Couldn't join", { description: error.message }),
    }),
  );

  const open = offer.data?.state === "open";
  const { mutate } = join;
  useEffect(() => {
    if (!signedIn || !open || sessionStorage.getItem(agreedKey(eventId)) !== "yes") return;
    sessionStorage.removeItem(agreedKey(eventId));
    mutate({ eventId, secret });
  }, [signedIn, open, eventId, secret, mutate]);

  function agree() {
    if (signedIn) return join.mutate({ eventId, secret });
    sessionStorage.setItem(agreedKey(eventId), "yes");
    void navigate({ to: "/login", search: { next: `/join/${token}` } });
  }

  if (offer.isError) {
    return (
      <div className="grid justify-items-start gap-4 px-(--gutter) pb-10 pt-[calc(var(--header-h)+2rem)]">
        <h1 className="font-ceremony text-display leading-none">Couldn't open the link</h1>
        <p className="text-text-muted">Check your connection and try again.</p>
        <Button variant="secondary" loading={offer.isFetching} onClick={() => void offer.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (!offer.data) {
    return (
      <div role="status" aria-busy="true" aria-label="Opening the link" className="grid max-w-2xl gap-5 px-(--gutter) pb-10 pt-[calc(var(--header-h)+2rem)]">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-6 w-80 max-w-full" />
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }
  if (offer.data.state === "member") return <Navigate to="/invitations/$id" params={{ id: eventId }} replace />;
  if (offer.data.state === "closed") return <ClosedLink />;

  const { card, from } = offer.data;
  const as = offer.data.place === 1 ? "as the bride" : offer.data.place === 2 ? "as the groom" : "to help";
  const venue = venueLine(card);
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="grid place-items-center px-6 pb-10 pt-[calc(var(--header-h)+2rem)] lg:pb-16" style={{ background: fieldFor(card.preset, card.look) }}>
        <InvitationThumb card={card} size="lg" className="w-52 -rotate-2 sm:w-64 lg:w-[min(27rem,calc((100svh-12rem)*9/16))]" />
      </div>
      <div className="grid content-center justify-items-start gap-6 px-6 py-10 md:px-12 lg:px-16 lg:pt-[calc(var(--header-h)+2rem)]">
        <p className="text-lead font-bold">{from} invited you</p>
        <h1 className="text-balance break-words font-ceremony text-[clamp(2rem,3.6vw,2.75rem)] leading-[1.08] tracking-[-0.015em]">
          Join {titleCase(card.name1)} & {titleCase(card.name2)} {as}?
        </h1>
        <p className="text-body font-semibold">
          {invitationDate(card)}
          {venue ? <span className="block font-medium text-text-muted">{venue}</span> : null}
        </p>
        <ul className="w-full max-w-xl divide-y divide-border border-y border-border text-body font-semibold">
          {["Check the card and change its words.", "Add families and send their links.", "See every reply as it comes in."].map((line) => (
            <li key={line} className="flex items-center gap-3 py-3">
              <Leaf state="coming" className="h-8 w-7 shrink-0" />
              {line}
            </li>
          ))}
        </ul>
        <div className="grid w-full max-w-xl gap-2 sm:grid-cols-[2fr_1fr]">
          <Button size="lg" loading={join.isPending} disabled={signedIn === null} onClick={agree}>
            Yes, join {as}
          </Button>
          <Link to={signedIn ? "/invitations" : "/"} className={buttonStyles({ variant: "secondary", size: "lg" })}>
            Not now
          </Link>
        </div>
        {signedIn === false ? <p className="text-body text-text-muted">You'll sign in next, then you're in.</p> : null}
      </div>
    </div>
  );
}
