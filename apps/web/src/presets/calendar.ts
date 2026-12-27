import { type Card, honourees, joinPlace, occasionOf } from "@invite-me/api/invites/card";
import { isGoogleMapsUrl } from "@invite-me/api/invites/maps";

function icsEscape(text: string) {
  return text.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
}

/** All-day calendar file: the card's times are free text, so they go in the description rather than guessed into a start time. */
export function downloadCalendar(card: Card, description: string) {
  const day = card.date.replaceAll("-", "");
  const next = new Date(`${card.date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const end = next.toISOString().slice(0, 10).replaceAll("-", "");
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//InviteMe//EN",
    "BEGIN:VEVENT",
    `UID:${day}-${honourees(card).join("-")}@inviteme`.replace(/\s/g, ""),
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`,
    `DTSTART;VALUE=DATE:${day}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${icsEscape(occasionOf(card) === "birthday" ? `${card.name1}'s birthday` : honourees(card).join(" & "))}`,
    `LOCATION:${icsEscape(placeLine(card))}`,
    `DESCRIPTION:${icsEscape(description)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/calendar" }));
  const a = Object.assign(document.createElement("a"), { href: url, download: "invitation.ics" });
  a.click();
  URL.revokeObjectURL(url);
}

/** Where the venue is, as one line; blank parts are dropped. */
export function placeLine(card: Card): string {
  return joinPlace(card.venueName, card.city);
}

/** Link that opens the venue in Google Maps: the host's own link when given, else a search; "" when there is neither. */
export function mapsLinkFor(card: Card): string {
  if (card.mapsUrl && isGoogleMapsUrl(card.mapsUrl)) return card.mapsUrl;
  const place = placeLine(card);
  return place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : "";
}
