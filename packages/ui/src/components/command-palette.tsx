import { Autocomplete } from "@base-ui/react/autocomplete";
import { Dialog } from "@base-ui/react/dialog";
import { cn } from "@invite-me/ui/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Search } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";

import { Kbd } from "./kbd";

export type CommandItem = {
  id: string;
  label: string;
  /** Context at the row's end, for example "Guest" or "Invitation". */
  hint?: string;
  icon?: LucideIcon;
  /** Extra words the query also matches, for example a guest's nickname. */
  keywords?: string[];
  onSelect: () => void;
};

export type CommandGroup = { label: string; items: CommandItem[] };

type PaletteEntry = { value: string; items: CommandItem[] };

const NO_MATCHES = "No matches. Try a guest's name or an invitation.";

function itemLabel(item: CommandItem) {
  return item.label;
}

/** Every word of the query must appear in the label, hint or keywords. An empty query matches all. */
function matchesItem(item: CommandItem, query: string) {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = [item.label, item.hint, ...(item.keywords ?? [])].filter(Boolean).join(" ").toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

/**
 * The command palette: one search field over grouped actions. Top-anchored on desktop, full-width near
 * the top on phones. Arrow keys move, Enter runs the highlighted item, Escape closes. The palette
 * closes before an item's `onSelect` runs.
 */
export function CommandPalette({
  open,
  onOpenChange,
  groups,
  placeholder = "Search guests, invitations, and pages",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groups: CommandGroup[];
  placeholder?: string;
}) {
  const entries: PaletteEntry[] = useMemo(() => groups.map((group) => ({ value: group.label, items: group.items })), [groups]);

  function choose(item: CommandItem) {
    onOpenChange(false);
    item.onSelect();
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-(--z-modal) bg-overlay transition-opacity duration-(--duration-base) ease-(--ease-out) data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <Dialog.Viewport className="fixed inset-0 z-(--z-modal) flex items-start justify-center overflow-hidden px-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-4 md:pt-[min(14dvh,8rem)]">
          <Dialog.Popup
            className={cn(
              "flex max-h-[min(36rem,calc(100dvh-1rem))] w-full flex-col overflow-hidden rounded-xl border border-border bg-surface-raised text-text shadow-overlay outline-none md:w-[min(100%,36rem)]",
              "transition-[transform,opacity] duration-(--duration-fast) ease-(--ease-out) data-[starting-style]:scale-95 data-[starting-style]:opacity-0 data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
            )}
          >
            <Dialog.Title className="sr-only">Command palette</Dialog.Title>
            <Autocomplete.Root items={entries} itemToStringValue={itemLabel} filter={matchesItem} autoHighlight="always" keepHighlight open inline>
              <Autocomplete.InputGroup className="flex h-12 shrink-0 items-center gap-3 border-b border-border px-4">
                <Search className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden />
                <Autocomplete.Input
                  aria-label="Search commands"
                  placeholder={placeholder}
                  data-command-palette-input
                  className="min-w-0 flex-1 bg-transparent text-body text-text outline-none"
                />
              </Autocomplete.InputGroup>

              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
                <Autocomplete.Status className="sr-only" />
                <Autocomplete.Empty className="px-4 py-8 text-label text-text-muted empty:hidden">{NO_MATCHES}</Autocomplete.Empty>
                <Autocomplete.List>
                  {(group: PaletteEntry) => (
                    <Autocomplete.Group key={group.value} items={group.items} className="pb-1">
                      <Autocomplete.GroupLabel className="px-4 pt-3 pb-1 text-label font-medium text-text-muted select-none">{group.value}</Autocomplete.GroupLabel>
                      <Autocomplete.Collection>
                        {(item: CommandItem) => (
                          <Autocomplete.Item
                            key={item.id}
                            value={item}
                            onClick={() => choose(item)}
                            className="mx-2 flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-md px-3 text-label text-text outline-none data-highlighted:bg-primary-soft"
                          >
                            {item.icon ? <item.icon className="size-5 shrink-0 text-text-muted" strokeWidth={1.75} aria-hidden /> : null}
                            <span className="min-w-0 flex-1">{item.label}</span>
                            {item.hint ? <span className="shrink-0 text-caption text-text-muted">{item.hint}</span> : null}
                          </Autocomplete.Item>
                        )}
                      </Autocomplete.Collection>
                    </Autocomplete.Group>
                  )}
                </Autocomplete.List>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border px-4 py-2.5 text-label text-text-muted">
                <span className="flex items-center gap-2">
                  <Kbd>Enter</Kbd>
                  open
                </span>
                <span className="flex items-center gap-2">
                  <Kbd>Esc</Kbd>
                  close
                </span>
              </div>
            </Autocomplete.Root>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function isTextEntry(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement;
}

/**
 * Ctrl+K or Cmd+K calls `onOpen`. It is ignored while typing in any field except the palette's own
 * search input, so it never steals a shortcut from a form.
 */
export function useCommandShortcut(onOpen: () => void) {
  const onOpenRef = useRef(onOpen);

  useEffect(() => {
    onOpenRef.current = onOpen;
  });

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return;
      const target = event.target;
      const ownInput = target instanceof HTMLElement && target.hasAttribute("data-command-palette-input");
      if (isTextEntry(target) && !ownInput) return;
      event.preventDefault();
      onOpenRef.current();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);
}
