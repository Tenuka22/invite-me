import { langOf, useCopy } from "./copy";
import type { GuestPartyView } from "./types";

/**
 * Who the card is for: the guest's name with their seats and table. On a printed template with
 * no guest chosen it is a blank line to write the name on by hand.
 */
export function Invited({ party, print }: { party: GuestPartyView; print?: boolean }) {
  const { c } = useCopy();
  const name = party.displayName.trim();
  if (!name && !print) return null;
  // A non-breaking space before each dot keeps it on the line it follows, so no line starts with "·".
  const detail = [party.seats > 1 ? c.seats(party.seats) : "", party.seatLabel ?? ""].filter(Boolean).join("\u00a0· ");
  return (
    <p className="invited">
      <span className="invited-label">{c.invited}</span>
      {name ? (
        <span className="invited-name">
          <span lang={langOf(name)}>{name}</span>
          {detail ? (
            <>
              {"\u00a0·"}
              <span className="invited-detail"> {detail}</span>
            </>
          ) : null}
        </span>
      ) : (
        <span className="invited-blank" />
      )}
    </p>
  );
}
