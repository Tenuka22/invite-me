import { OG_VERSION } from "./og-version";

export const SITE_URL = "https://invite-me.tenu22.dev";
export const SITE_NAME = "Invite Me";
/** Changes whenever scripts/seo-assets.ts regenerates the share images, busting social-preview caches. */
export { OG_VERSION };
export const ogImage = (image: string) => `${SITE_URL}/og/${image}.jpg?v=${OG_VERSION}`;
/** The maker's own site, linked from every structured-data block so search engines connect the two. */
export const AUTHOR = { "@type": "Person", name: "Tenuka Omaljith", url: "https://tenu22.dev", sameAs: ["https://github.com/Tenuka22"] } as const;

export const HOME_TITLE = "Invite Me: Sri Lankan wedding and birthday invitations online";
export const HOME_DESCRIPTION = "Free online wedding and birthday invitations for Sri Lanka. Send every family a private link on WhatsApp, in English or Sinhala, and see who is coming.";

/** Title, description, canonical and share-card tags for one public page. `image` is a 1200x630 file under `/og`. */
export function pageHead({ title, description, path, image = "home", imageAlt = title, jsonLd }: { title: string; description: string; path: string; image?: string; imageAlt?: string; jsonLd?: object }) {
  const url = SITE_URL + path;
  const picture = ogImage(image);
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_LK" },
      { property: "og:url", content: url },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: picture },
      { property: "og:image:secure_url", content: picture },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: imageAlt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: picture },
      { name: "twitter:image:alt", content: imageAlt },
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: jsonLd ? [{ type: "application/ld+json", children: JSON.stringify(jsonLd) }] : [],
  };
}

/** The share card of a private link: it must say nothing about the wedding, and stays out of search. */
export function privateLinkHead(title: string, description: string) {
  const picture = ogImage("invited");
  const alt = "You're invited. Open your invitation and tell them if you're coming.";
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "noindex, nofollow" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: SITE_NAME },
      { property: "og:locale", content: "en_LK" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: picture },
      { property: "og:image:secure_url", content: picture },
      { property: "og:image:type", content: "image/jpeg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: alt },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: picture },
      { name: "twitter:image:alt", content: alt },
    ],
  };
}

/** A breadcrumb trail in schema.org JSON-LD, from Home to the current page. */
export const breadcrumbs = (trail: readonly { name: string; path: string }[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    name: item.name,
    item: SITE_URL + item.path,
  })),
});

/** Shown on the landing page and repeated as structured data, so the two can't drift apart. */
export const QUESTIONS = [
  { q: "What is Invite Me?", a: "Invite Me is a web app for wedding and birthday invitations in Sri Lanka. You pick a design, add the names and date, and send each family a private link to open and reply." },
  { q: "Does it cost anything?", a: "No. There are no paid plans, and the code is free software anyone can read and run." },
  { q: "Do my guests need an account or an app?", a: "No. They tap their link, usually in WhatsApp, and the invitation opens in the browser." },
  { q: "Can the invitation be in Sinhala?", a: "Yes. You choose English or Sinhala for each family." },
  { q: "Can I print the invitations?", a: "Yes. Print them or save a PDF in A4, A5 or A6, with cut marks for a print shop." },
  { q: "Can more than one person manage an invitation?", a: "Yes. A wedding has a place for the bride and the groom, a birthday for the birthday person and the host, and each has three more for helpers, joined by invite link. Event planners can look after many weddings." },
  { q: "Who makes Invite Me?", a: "Invite Me at invite-me.tenu22.dev is made by Tenuka Omaljith (Tenu22) in Sri Lanka. It is its own free, open-source project and is not connected to other services with a similar name." },
] as const;

export const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: ["Invite Me by Tenu22", "Invite Me Sri Lanka", "invite-me.tenu22.dev"],
      url: SITE_URL,
      inLanguage: ["en", "si"],
      publisher: AUTHOR,
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: SITE_NAME,
      alternateName: ["Invite Me by Tenu22", "Invite Me Sri Lanka"],
      sameAs: ["https://github.com/Tenuka22/invite-me"],
      url: SITE_URL,
      description: HOME_DESCRIPTION,
      applicationCategory: "LifestyleApplication",
      operatingSystem: "Web",
      inLanguage: ["en", "si"],
      areaServed: "LK",
      image: ogImage("home"),
      offers: { "@type": "Offer", price: 0, priceCurrency: "LKR" },
      author: AUTHOR,
    },
    {
      "@type": "FAQPage",
      mainEntity: QUESTIONS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    },
  ],
};
