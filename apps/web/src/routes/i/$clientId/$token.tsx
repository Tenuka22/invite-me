import { type Card as CardData, musicOf, openingOf } from "@invite-me/api/invites/card";
import { parseLinkToken } from "@invite-me/api/invites/token";
import { Button } from "@invite-me/ui/components";
import { GuestSkeleton } from "@/components/skeletons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";

import { GuestCover } from "@/components/guest-cover";
import { GuestMusic } from "@/components/guest-music";
import { privateLinkHead } from "@/lib/seo";
import { presetFor } from "@/presets";
import type { GuestPartyView } from "@/presets/types";
import { orpc } from "@/utils/orpc";

type LinkInput = { clientId: string; partyId: string; secret: string };

// An invitation changes rarely and the guest is the only reader, so keep it fresh for minutes.
const INVITE_STALE_MS = 5 * 60 * 1000;

function inviteQuery(input: LinkInput) {
  return {
    ...orpc.invite.resolve.queryOptions({ input }),
    staleTime: INVITE_STALE_MS,
    refetchOnWindowFocus: false,
  };
}

function inputFrom(params: { clientId: string; token: string }): LinkInput | null {
  const link = parseLinkToken(params.token);
  return link ? { clientId: params.clientId, partyId: link.id, secret: link.secret } : null;
}

export const Route = createFileRoute("/i/$clientId/$token")({
  head: () => privateLinkHead("You're invited", "Open your invitation and tell them if you're coming."),
  // The invitation is read while the page is made and travels inside it, so a guest's browser makes one
  // request, not two and a preflight. The card is only drawn in the browser: its art would cost more CPU
  // than a free Worker allows a request.
  ssr: "data-only",
  // One guest's page: no cache may keep it.
  // The link secret is in the path; never send it as a Referer to map tiles or other sites.
  headers: () => ({ "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" }),
  loader: async ({ params, context }) => {
    const input = inputFrom(params);
    if (input) await context.queryClient.prefetchQuery(inviteQuery(input));
  },
  pendingComponent: GuestSkeleton,
  component: GuestInvite,
});

function GuestInvite() {
  const params = Route.useParams();
  const input = inputFrom(params);
  if (!input) return <Closed />;
  return <GuestLoader input={input} />;
}

function GuestLoader({ input }: { input: LinkInput }) {
  const invite = useQuery(inviteQuery(input));

  if (invite.isPending) {
    return (
      <GuestSkeleton />
    );
  }
  // Not reaching the server says nothing about the link, so don't call it closed.
  if (!invite.data) return <Unreachable message={invite.error?.message} busy={invite.isFetching} onRetry={() => void invite.refetch()} />;
  if (invite.data.state === "closed") return <Closed />;

  return <Sealed input={input} party={invite.data.party} card={invite.data.card} />;
}

type OpenProps = { input: LinkInput; party: GuestPartyView & { rsvp: string }; card: CardData };

/** Their cover first, with the card already under it. Someone coming back with an answer given has opened it before, and goes straight in. */
function Sealed(props: OpenProps) {
  const [sealed] = useState(props.party.rsvp === "pending" && openingOf(props.card) !== "none");
  const [open, setOpen] = useState(!sealed);
  const reveal = useCallback(() => setOpen(true), []);
  return (
    <>
      {/* Out of reach until it is uncovered: only looked at, not yet opened. */}
      <div inert={!open}>
        <Open {...props} opened={open} autoplay={sealed && open} />
      </div>
      {sealed ? <GuestCover card={props.card} name={props.party.displayName} locale={props.party.locale} onReveal={reveal} /> : null}
    </>
  );
}

/** `opened` once the guest has uncovered it; `autoplay` when their tap on the cover should also open a card that opens on a tap. */
function Open({ input, party, card, opened, autoplay }: OpenProps & { opened: boolean; autoplay: boolean }) {
  const recordOpen = useMutation(orpc.invite.recordOpen.mutationOptions());
  const counted = useRef(false);
  const queryClient = useQueryClient();
  const { clientId, partyId, secret } = input;
  const rsvp = useMutation(
    orpc.invite.rsvp.mutationOptions({
      // One at a time, in the order tapped, so the last answer is the one that stays.
      scope: { id: `rsvp-${partyId}` },
      // The answer shows at once, and goes back if the server doesn't take it.
      onMutate: async ({ status }) => {
        const { queryKey } = inviteQuery(input);
        // A read still on its way would put the old answer back.
        await queryClient.cancelQueries({ queryKey });
        const before = queryClient.getQueryData(queryKey);
        queryClient.setQueryData(queryKey, (data) => (data?.state === "open" ? { ...data, party: { ...data.party, rsvp: status } } : data));
        return { before };
      },
      onSuccess: (saved) => queryClient.setQueryData(inviteQuery(input).queryKey, saved),
      onError: (_error, _input, context) => queryClient.setQueryData(inviteQuery(input).queryKey, context?.before),
    }),
  );

  // One open per page view.
  useEffect(() => {
    if (!opened || counted.current) return;
    counted.current = true;
    recordOpen.mutate(input);
  }, [input, opened, recordOpen]);

  // The answer may have been given since on another phone, or the link turned off by the host.
  const latestAnswer = useCallback(async () => {
    const saved = await queryClient.fetchQuery({ ...inviteQuery({ clientId, partyId, secret }), staleTime: 0 });
    return saved.state === "open" ? saved.party.rsvp : "closed";
  }, [queryClient, clientId, partyId, secret]);

  const { GuestPage } = presetFor(card.preset);
  return (
    <>
      <GuestPage
        card={card}
        party={party}
        answer={party.rsvp}
        pending={rsvp.isPending ? rsvp.variables?.status : undefined}
        onAnswer={(status, headCount) => rsvp.mutate(status === "yes" ? { ...input, status, headCount } : { ...input, status })}
        answerError={rsvp.error?.message ?? null}
        latestAnswer={opened ? latestAnswer : undefined}
        autoplay={autoplay}
      />
      {opened ? <GuestMusic piece={musicOf(card)} locale={party.locale} /> : null}
    </>
  );
}

function Unreachable({ message, busy, onRetry }: { message: string | undefined; busy: boolean; onRetry: () => void }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-5 bg-background px-6 py-8 text-center text-text">
      <h1 className="max-w-[18ch] font-ceremony text-display font-medium">We couldn&apos;t open your invitation just now.</h1>
      <p aria-live="polite" className="max-w-[34ch] text-lead text-text-muted">
        {message ?? "Check your connection and try again."}
      </p>
      <p lang="si" className="max-w-[34ch] text-body leading-relaxed text-text-muted">
        ආරාධනා පත දැන් විවෘත කළ නොහැකි විය. නැවත උත්සාහ කරන්න.
      </p>
      <Button variant="secondary" loading={busy} onClick={onRetry}>
        Try again
      </Button>
    </main>
  );
}

/** The house frame for a link that does not open: a revoked, mistyped or expired link looks the same. */
function Closed() {
  return (
    <main className="grid min-h-dvh grid-rows-[1fr_auto] bg-background px-6 py-8 text-center text-text">
      <div className="grid place-content-center justify-items-center gap-5">
        <svg viewBox="0 0 64 64" className="size-14 text-ceremony" fill="none" stroke="currentColor" strokeWidth="1" aria-hidden>
          <circle cx="32" cy="32" r="30" />
          <circle cx="32" cy="32" r="23" />
          <circle cx="32" cy="32" r="16" />
          <circle cx="32" cy="32" r="9" />
        </svg>
        <h1 className="max-w-[18ch] font-ceremony text-display font-medium md:text-display-lg">This invitation link isn&apos;t available.</h1>
        <p className="max-w-[34ch] text-lead text-text-muted">Please ask the host for a fresh link.</p>
        {/* A closed link says nothing about its guest, so it speaks both languages. */}
        <p lang="si" className="max-w-[34ch] text-body leading-relaxed text-text-muted">
          මෙම ආරාධනා සබැඳිය දැන් විවෘත කළ නොහැක. කරුණාකර ආරාධනා කළ අයගෙන් නව සබැඳියක් ඉල්ලාගන්න.
        </p>
      </div>
      <p className="text-label text-text-muted">InviteMe · Built by Tenu22</p>
    </main>
  );
}
