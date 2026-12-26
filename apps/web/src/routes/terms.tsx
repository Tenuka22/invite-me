import { createFileRoute } from "@tanstack/react-router";

import { LegalArticle } from "@/components/legal-article";
import { SiteFooter } from "@/components/landing-sections";
import { HostShell } from "@/components/host-shell";
import { pageHead } from "@/lib/seo";
import { loadVisitor, useVisitor } from "@/lib/visitor";

export const Route = createFileRoute("/terms")({
  head: () =>
    pageHead({
      title: "Terms of use · Invite Me",
      description: "The rules for using Invite Me: your content, private invitation links, acceptable use, and the free software licence.",
      path: "/terms",
      imageAlt: "Invite Me — terms of use",
    }),
  beforeLoad: loadVisitor,
  component: TermsPage,
});

function TermsPage() {
  const { signedIn } = useVisitor(Route.useRouteContext());
  return (
    <>
      <HostShell signedIn={signedIn}>
        <LegalArticle
          title="Terms of use"
          intro="Invite Me is a free, self-hostable invitation service. By using it, you agree to these simple rules."
          updated="24 December 2026"
          sections={[
            {
              heading: "The service",
              paragraphs: ["Invite Me lets you create a wedding or birthday invitation, send a private link to each family, and keep track of replies. It is provided free of charge, as is, without a warranty of uninterrupted or error-free availability. There are no paid plans."],
            },
            {
              heading: "Your content and responsibility",
              paragraphs: ["The names, dates, messages, guest lists, and notes you enter are yours. You are responsible for having permission to enter and share other people's details, and for making sure your invitations do not contain unlawful, defamatory, or harmful content."],
            },
            {
              heading: "Private links",
              paragraphs: ["Every family's link contains a secret. Treat it like a password and send it only to the intended family. Anyone who holds the link can view that invitation and submit a reply. You can revoke a link or delete a family at any time; we are not responsible for links you forward or share publicly."],
            },
            {
              heading: "Acceptable use",
              bullets: [
                "Do not use the service for spam, harassment, fraud, or any unlawful purpose.",
                "Do not try to access other people's invitations, guess invitation secrets, or bypass link revocation.",
                "Do not scrape, overload, or automate the service in a way that disrupts other people; rate limits and access blocks may be applied.",
              ],
            },
            {
              heading: "Software licence",
              paragraphs: ["The Invite Me source code is free software licensed under the GNU Affero General Public License, version 3 or later. That licence covers the software, not the invitation content you create with it."],
            },
            {
              heading: "Changes and availability",
              paragraphs: ["The service may change, be paused, or stop without notice; the source code remains available in the repository so anyone can run their own copy. Continued use after an update to these terms means you accept the updated terms."],
            },
            {
              heading: "Contact",
              paragraphs: ["Questions about these terms, or requests to delete your account and data, can be sent through tenu22.dev. Security issues should be reported as described in SECURITY.md in the repository."],
            },
          ]}
        />
      </HostShell>
      <SiteFooter />
    </>
  );
}
