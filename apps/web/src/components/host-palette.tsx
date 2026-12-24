import { CommandPalette, useCommandShortcut, type CommandGroup } from "@invite-me/ui/components";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Home, Mail, Moon, Palette, Plus, Sun, User, Users } from "lucide-react";
import { useMemo } from "react";

import { invitationTitle } from "@/components/invitation-card";
import { type Theme, applyTheme, setTheme } from "@/lib/theme";
import { orpc } from "@/utils/orpc";

/** Moves to the other of light and dark; "system" counts as whatever it currently shows. */
function flipTheme() {
  const dark = document.documentElement.classList.contains("dark");
  const next: Theme = dark ? "light" : "dark";
  setTheme(next);
  applyTheme(next);
}

/**
 * Ctrl+K or Cmd+K for the host: jump to a page or an invitation's guest list, start a new invitation,
 * or flip light and dark. Only mounted for signed-in hosts.
 */
export function HostPalette({ open, onOpenChange, onNew }: { open: boolean; onOpenChange: (open: boolean) => void; /** Absent when this account can't start another wedding. */ onNew?: () => void }) {
  const navigate = useNavigate();
  useCommandShortcut(() => onOpenChange(true));
  // Fetched only once the palette has been opened, so it costs nothing until used.
  const invitations = useQuery({ ...orpc.invitations.list.queryOptions(), enabled: open });

  const groups = useMemo<CommandGroup[]>(() => {
    const dark = typeof document !== "undefined" && document.documentElement.classList.contains("dark");
    const list = invitations.data ?? [];
    return [
      {
        label: "Go to",
        items: [
          { id: "home", label: "Home", icon: Home, keywords: ["dashboard", "next up"], onSelect: () => void navigate({ to: "/" }) },
          { id: "invitations", label: "Invitations", icon: Mail, keywords: ["weddings", "cards"], onSelect: () => void navigate({ to: "/invitations" }) },
          { id: "designs", label: "Designs", icon: Palette, keywords: ["templates", "cards", "preview"], onSelect: () => void navigate({ to: "/designs" }) },
          { id: "profile", label: "Profile", icon: User, keywords: ["account", "settings", "language"], onSelect: () => void navigate({ to: "/profile" }) },
        ],
      },
      {
        label: "Actions",
        items: [
          ...(onNew ? [{ id: "new", label: "New invitation", icon: Plus, keywords: ["create", "design"], onSelect: onNew }] : []),
          { id: "theme", label: dark ? "Switch to light mode" : "Switch to dark mode", icon: dark ? Sun : Moon, keywords: ["theme", "appearance", "night"], onSelect: flipTheme },
        ],
      },
      ...(list.length
        ? [
            {
              label: "Invitations",
              items: list.flatMap((inv) => {
                const title = invitationTitle(inv.card);
                return [
                  { id: `open-${inv.id}`, label: title, hint: "Open", icon: Mail, keywords: [inv.card.name1, inv.card.name2], onSelect: () => void navigate({ to: "/invitations/$id", params: { id: inv.id } }) },
                  { id: `guests-${inv.id}`, label: `Guests for ${title}`, hint: "Guest list", icon: Users, keywords: [inv.card.name1, inv.card.name2, "rsvp", "replies"], onSelect: () => void navigate({ to: "/invitations/$id/guests", params: { id: inv.id } }) },
                ];
              }),
            },
          ]
        : []),
    ];
  }, [invitations.data, navigate, onNew, open]);

  return <CommandPalette open={open} onOpenChange={onOpenChange} groups={groups} placeholder="Search pages and invitations" />;
}
