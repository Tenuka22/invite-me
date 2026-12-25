import { BottomSheet } from "@invite-me/ui/beui/bottom-sheet";
import { Drawer } from "@invite-me/ui/beui/drawer";
import { MorphingModal } from "@invite-me/ui/beui/morphing-modal";
import { useKeyboardHeight } from "@invite-me/ui/lib/hooks/use-keyboard-height";
import { WIDE, useMediaQuery } from "@invite-me/ui/lib/hooks/use-media-query";
import { cn } from "@invite-me/ui/lib/utils";
import { X } from "lucide-react";
import { type MouseEvent, type ReactElement, type ReactNode, type RefObject, cloneElement, createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { Button } from "./button";

const DialogContext = createContext<{ open: boolean; setOpen: (open: boolean) => void; opener: Element | null }>({ open: false, setOpen: () => {}, opener: null });

/** How long a closed dialog keeps what it showed, so it can slide away with its content. */
const LEAVE_MS = 500;

/** What has the focus, or the button of the menu it is in: a menu is gone by the time the dialog closes. */
function openerNow() {
  const active = document.activeElement;
  const button = active?.closest("[role=menu]")?.getAttribute("aria-labelledby");
  return button ? document.getElementById(button) : active;
}

type DialogProps = { open?: boolean; onOpenChange?: (open: boolean) => void; children: ReactNode };

/** Open state for `DialogContent` and `AlertDialogContent`. Leave out `open` when a `DialogTrigger` opens it. */
export function Dialog({ open: controlled, onOpenChange, children }: DialogProps) {
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const [wasOpen, setWasOpen] = useState(open);
  const [leaving, setLeaving] = useState(false);
  // Read before the content mounts, since a field in it may take the focus at once.
  const [opener, setOpener] = useState<Element | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    setLeaving(!open);
    if (open) setOpener(openerNow());
  }
  // Callers often drop the content in the same render that closes the dialog.
  const shown = useRef(children);
  useLayoutEffect(() => {
    if (open) shown.current = children;
  });
  useEffect(() => {
    if (!leaving) return;
    const timer = setTimeout(() => setLeaving(false), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [leaving]);
  const setOpen = (next: boolean) => {
    setOwn(next);
    onOpenChange?.(next);
  };
  return <DialogContext value={{ open, setOpen, opener }}>{leaving ? shown.current : children}</DialogContext>;
}

type Pressable = ReactElement<{ onClick?: (event: MouseEvent<HTMLElement>) => void; children?: ReactNode }>;

/** `render` is the button; pressing it opens or closes the dialog around it. */
function Toggler({ render, to, children }: { render: Pressable; to: boolean; children: ReactNode }) {
  const { setOpen } = useContext(DialogContext);
  return cloneElement(
    render,
    {
      onClick: (event) => {
        render.props.onClick?.(event);
        if (!event.defaultPrevented) setOpen(to);
      },
    },
    children,
  );
}
export const DialogTrigger = (props: { render: Pressable; children: ReactNode }) => <Toggler {...props} to />;
export const DialogClose = (props: { render: Pressable; children: ReactNode }) => <Toggler {...props} to={false} />;

/** Overlays leave the page, so nothing around them can clip or move them. */
function Portal({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? createPortal(children, document.body) : null;
}

/** Sends focus back to what opened the dialog, or to `target` when that is gone. */
function useFinalFocus(open: boolean, opener: Element | null, target?: RefObject<HTMLElement | null>) {
  const was = useRef(open);
  useEffect(() => {
    const closed = was.current && !open;
    was.current = open;
    if (!closed) return;
    const frame = requestAnimationFrame(() => {
      const active = document.activeElement;
      if (active && active !== document.body && !active.closest("[inert]")) return;
      const back = opener instanceof HTMLElement && opener !== document.body && opener.isConnected ? opener : target?.current;
      back?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [open, opener, target]);
}

const WIDTH = { sm: "md:max-w-[28rem]", md: "md:w-[28rem]", lg: "md:w-[34rem]", xl: "md:max-w-[60rem]" } as const;
const TITLE = "font-ceremony text-heading tracking-[-0.01em]";

/**
 * Options, a form or a question. Phones get a bottom sheet that follows the finger; wide screens a panel at the right
 * edge, beside what it changes (`sm` and `xl` stand in the middle there).
 */
export function DialogContent({
  title,
  description,
  footer,
  size = "md",
  mustAnswer,
  finalFocus,
  children,
}: {
  title: string;
  description?: string;
  /** Sticky footer: the actions. */
  footer?: ReactNode;
  size?: keyof typeof WIDTH;
  /** One of the actions has to be picked: no close button, and Escape, a swipe or a press outside do nothing. */
  mustAnswer?: boolean;
  /** Where focus returns on close, for a dialog opened without a trigger. */
  finalFocus?: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const { open, setOpen: change, opener } = useContext(DialogContext);
  const setOpen = (next: boolean) => {
    if (next || !mustAnswer) change(next);
  };
  const wide = useMediaQuery(WIDE);
  useKeyboardHeight(open && !wide);
  useFinalFocus(open, opener, finalFocus);

  const close = mustAnswer ? null : (
    <Button variant="ghost" size="icon" aria-label="Close" className="absolute right-3 top-3 rounded-full text-text-muted md:top-5" onClick={() => setOpen(false)}>
      <X className="size-5" aria-hidden />
    </Button>
  );
  const actions = footer ? (
    <div className="flex shrink-0 flex-wrap items-center justify-end gap-3 border-t border-border px-5 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 md:px-6 md:pb-5">{footer}</div>
  ) : null;

  if (!wide) {
    return (
      <BottomSheet
        open={open}
        onOpenChange={setOpen}
        snapPoints={["auto"]}
        title={title}
        description={description}
        footer={
          <>
            {actions}
            {close}
          </>
        }
      >
        {children}
      </BottomSheet>
    );
  }

  const body = (
    <>
      <div className="shrink-0 px-6 pb-3 pt-6">
        <h2 className={cn("pr-11", TITLE)}>{title}</h2>
        {description ? <p className="mt-1 text-label text-text-muted">{description}</p> : null}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-6 pt-2 [mask-image:linear-gradient(to_bottom,transparent,black_0.5rem)]">{children}</div>
      {actions}
      {close}
    </>
  );
  return (
    <Portal>
      {size === "sm" || size === "xl" ? (
        <MorphingModal viewId={open ? "dialog" : null} onClose={() => setOpen(false)} placement="center" ariaLabel={title} className={cn("bg-surface-raised text-text", WIDTH[size])} bodyClassName="p-0">
          <div className="relative flex max-h-[min(90dvh,52rem)] flex-col">{body}</div>
        </MorphingModal>
      ) : (
        <Drawer open={open} onOpenChange={setOpen} ariaLabel={title} className={cn("text-text", WIDTH[size])}>
          {body}
        </Drawer>
      )}
    </Portal>
  );
}

export const AlertDialog = Dialog;
export const AlertDialogTrigger = DialogTrigger;

/** Confirmation for irreversible actions only. Prefer an Undo toast for anything that can be undone. */
export function AlertDialogContent({
  title,
  description,
  confirmLabel,
  onConfirm,
  loading,
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
  loading?: boolean;
}) {
  const { open, setOpen, opener } = useContext(DialogContext);
  const wide = useMediaQuery(WIDE);
  useFinalFocus(open, opener);
  return (
    <Portal>
      <MorphingModal viewId={open ? "question" : null} onClose={() => setOpen(false)} placement={wide ? "center" : "bottom"} className="max-w-[28rem] bg-surface-raised text-text">
        <h2 className={TITLE}>{title}</h2>
        <p className="mt-2 text-text-muted">{description}</p>
        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          <Button variant="secondary" onClick={() => setOpen(false)}>
            Keep it
          </Button>
          <Button variant="danger" loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </MorphingModal>
    </Portal>
  );
}
