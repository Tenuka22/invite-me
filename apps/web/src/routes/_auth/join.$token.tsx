import { parseLinkToken } from "@invite-me/api/invites/token";
import { Button, buttonStyles, Skeleton } from "@invite-me/ui/components";
import { toast } from "@invite-me/ui/components/toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";

import { Sheaf } from "@/components/betel";
import { NotFound } from "@/components/not-found";
import { orpc } from "@/utils/orpc";

/** Where a partner link leads. Opening it changes nothing; pressing the button does. */
export const Route = createFileRoute("/_auth/join/$token")({
  head: () => ({ meta: [{ title: "Manage an invitation · Invite Me" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" }] }),
  component: JoinPage,
});

function JoinPage() {
  const link = parseLinkToken(Route.useParams().token);
  return link ? <Join eventId={link.id} secret={link.secret} /> : <ClosedLink />;
}

function ClosedLink() {
  return <NotFound inline title="This link doesn't work any more" description="It has expired, or someone already used it. Ask for a new one." />;
}

const titleCase = (text: string) => text.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());

function Join({ eventId, secret }: { eventId: string; secret: string }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const offer = useQuery({ ...orpc.partners.readLink.queryOptions({ input: { eventId, secret } }), staleTime: Number.POSITIVE_INFINITY });
  const join = useMutation(
    orpc.partners.join.mutationOptions({
      onSuccess: async () => {
        toast.success("You're in", { description: "You can edit the card and the guest list now." });
        await queryClient.invalidateQueries({ queryKey: orpc.account.key() });
        await queryClient.invalidateQueries({ queryKey: orpc.invitations.key() });
        await navigate({ to: "/invitations/$id", params: { id: eventId }, replace: true });
      },
      onError: (error) => toast.error("Couldn't join", { description: error.message }),
    }),
  );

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
  return (
    <div className="grid items-center gap-10 py-8 md:grid-cols-[7fr_5fr] md:py-16">
      <div className="grid justify-items-start gap-6">
        <h1 className="text-balance break-words font-ceremony text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.88] tracking-[-0.025em]">
          Help manage {titleCase(first)} & {titleCase(second)}
        </h1>
        <p className="max-w-[46ch] text-pretty text-lead text-text-muted">
          {offer.data.from} is asking you to look after this wedding invitation{offer.data.side ? ` as the ${offer.data.side === 1 ? "bride" : "groom"}` : " with them"}. You can edit the card, add guests and see every reply.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="lg" loading={join.isPending} onClick={() => join.mutate({ eventId, secret })}>
            Join the invitation
          </Button>
          <Link to="/invitations" className={buttonStyles({ variant: "secondary", size: "lg" })}>
            Not now
          </Link>
        </div>
      </div>
      <Sheaf counts={{ coming: 9, maybe: 0, declined: 0, waiting: 0 }} label="A sheaf of betel leaves" className="mx-auto w-full max-w-sm" />
    </div>
  );
}
