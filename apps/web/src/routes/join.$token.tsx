import { parseLinkToken } from "@invite-me/api/invites/token";
import { Button, buttonStyles, Skeleton } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { Sheaf } from "@/components/betel";
import { HostShell } from "@/components/host-shell";
import { NotFound } from "@/components/not-found";
import { loadVisitor } from "@/lib/visitor";
import { getSession } from "@/lib/auth-client";
import { orpc } from "@/utils/orpc";

/**
 * Where an invite link leads, open to anyone holding it: it shows who is asking and as what before any
 * sign-in. Opening it changes nothing; pressing the button does.
 */
export const Route = createFileRoute("/join/$token")({
  ssr: false,
  head: () => ({ meta: [{ title: "Join a wedding · Invite Me" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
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
    <HostShell signedIn={signedIn === true}>
      {link ? <Join eventId={link.id} secret={link.secret} token={token} signedIn={signedIn} /> : <ClosedLink />}
    </HostShell>
  );
}

/** Set by "Yes, join" before signing in, so coming back from sign-in finishes the job without asking twice. */
const agreedKey = (eventId: string) => `invite-me-join:${eventId}`;

function ClosedLink() {
  return <NotFound inline title="This link doesn't work any more" description="It has expired, or someone already used it. Ask for a new one." />;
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
      <div className="grid justify-items-start gap-4 py-10">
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
      <div role="status" aria-busy="true" aria-label="Opening the link" className="grid max-w-2xl gap-5 py-10">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-6 w-80 max-w-full" />
        <Skeleton className="h-12 w-48" />
      </div>
    );
  }
  if (offer.data.state === "member") return <Navigate to="/invitations/$id" params={{ id: eventId }} replace />;
  if (offer.data.state === "closed") return <ClosedLink />;

  const [first, second] = offer.data.names;
  const as = offer.data.side === 1 ? "bride" : "groom";
  return (
    <div className="grid items-center gap-10 py-8 md:grid-cols-[7fr_5fr] md:py-16">
      <div className="grid justify-items-start gap-6">
        <h1 className="text-balance break-words font-ceremony text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.88] tracking-[-0.025em]">
          Join {titleCase(first)} & {titleCase(second)} as the {as}?
        </h1>
        <p className="max-w-[46ch] text-pretty text-lead text-text-muted">
          {offer.data.from} is asking you to look after this wedding invitation. You'll be able to edit the card, add guests and see every reply.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" loading={join.isPending} disabled={signedIn === null} onClick={agree}>
            Yes, join as the {as}
          </Button>
          <Link to={signedIn ? "/invitations" : "/"} className={buttonStyles({ variant: "secondary", size: "lg" })}>
            Not now
          </Link>
        </div>
        {signedIn === false ? <p className="text-body text-text-muted">You'll sign in next, then you're in.</p> : null}
      </div>
      <Sheaf counts={{ coming: 9, maybe: 0, declined: 0, waiting: 0 }} label="A sheaf of betel leaves" className="mx-auto w-full max-w-sm" />
    </div>
  );
}
