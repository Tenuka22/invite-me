import { createFileRoute } from "@tanstack/react-router";

import { LegalArticle } from "@/components/legal-article";
import { SiteFooter } from "@/components/landing-sections";
import { HostShell } from "@/components/host-shell";
import { pageHead } from "@/lib/seo";
import { loadVisitor, useVisitor } from "@/lib/visitor";

export const Route = createFileRoute("/privacy")({
  head: () =>
    pageHead({
      title: "Privacy policy · Invite Me",
      description: "What Invite Me stores, who can see it, and how to delete your invitation and guest data.",
      path: "/privacy",
      imageAlt: "Invite Me — privacy policy",
    }),
  beforeLoad: loadVisitor,
  component: PrivacyPage,
});

function PrivacyPage() {
  const { signedIn } = useVisitor(Route.useRouteContext());
  return (
    <>
      <HostShell signedIn={signedIn}>
        <LegalArticle
          title="Privacy policy"
          intro="Invite Me is a free tool for sending wedding and birthday invitations and counting replies. This page explains, in plain language, what is stored and who can see it."
          updated="25 December 2026"
          sections={[
            {
              heading: "Who runs this",
              paragraphs: ["Invite Me is made by Tenuka Omaljith (tenu22.dev) and published as free software under the AGPL-3.0-or-later licence at github.com/Tenuka22/invite-me. There is no company, advertising network, or data broker behind it."],
            },
            {
              heading: "What we store",
              bullets: [
                "Host account: your email address, name and profile picture when you sign in with Google, GitHub, or a one-time email code.",
                "Invitation details you enter: the names, age if you give it, date, venue, venue map link, message, language (English or Sinhala), and your chosen design and colours.",
                "Guest details you enter: each family's name, member names, seat or table, notes, their RSVP answer, and when their invitation link was opened.",
              ],
            },
            {
              heading: "Why we use it",
              paragraphs: ["Only to run the service: to show each family their invitation, let them reply, show you who is coming, and let you print or share cards. We do not sell data, run ads, or build profiles of guests or hosts."],
            },
            {
              heading: "Who can see it",
              paragraphs: ["The people connected to an invitation (those in its roles, their helpers, and any planner) can see its guest list and replies. A guest can see only their own family's invitation and reply form. Guest pages carry noindex, nofollow so search engines do not list them."],
            },
            {
              heading: "Private links are secrets",
              paragraphs: ["Each family's link contains a secret that acts like a password: anyone who has the link can open that family's invitation and answer for them. Please send it only to the intended family. Revoking a link immediately stops it from working; deleting a family removes their details."],
            },
            {
              heading: "Services involved",
              bullets: [
                "Cloudflare Workers and D1 host the app and store the data.",
                "Google or GitHub handle sign-in if you choose them; Resend sends one-time sign-in codes if email sign-in is enabled.",
                "OpenStreetMap tiles are used only when a venue map is shown on a card.",
                "PostHog (hosted in the EU) measures how visitors and signed-in hosts use the site: pages, clicks, errors, speed, and session recordings with typed text hidden. For a signed-in host it is linked to their name and email.",
                "Guest pages load no analytics, advertising, or social tracking scripts.",
              ],
            },
            {
              heading: "Cookies and local storage",
              bullets: [
                "A Better Auth session cookie keeps hosts signed in for 30 days (HttpOnly, Secure, SameSite=None).",
                "A small invite-me-host cookie on this site tells the server whether to show the signed-in home page.",
                "Your light or dark theme choice is stored in your browser's localStorage.",
                "PostHog keeps an anonymous identifier in a cookie and localStorage, on every page except guest invitations.",
              ],
            },
            {
              heading: "Keeping and deleting data",
              paragraphs: ["Sign-in codes expire after 10 minutes. Invitation and guest data stays until you delete it: deleting an invitation removes its event, guest list, and partner access. To delete your account and any remaining data, contact Tenuka through tenu22.dev."],
            },
            {
              heading: "Security",
              paragraphs: ["Links are signed with a secret derived on the server, traffic is served over HTTPS with HSTS, host changes check the request origin, and sign-in and guest actions are rate-limited. If you find a problem, please follow SECURITY.md in the source repository."],
            },
            {
              heading: "Children and sensitive details",
              paragraphs: ["Guests do not need an account to open an invitation, so families can share a link with relatives of any age. Hosts should avoid putting sensitive personal or medical details about anyone, especially minors, into guest notes."],
            },
            {
              heading: "Changes and contact",
              paragraphs: ["If this policy changes, the updated date at the top will change and the source repository will show the diff. Questions or deletion requests: tenu22.dev."],
            },
          ]}
        />
      </HostShell>
      <SiteFooter />
    </>
  );
}
