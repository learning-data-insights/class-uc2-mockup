/** Focus management for every modal dialog and drawer (WCAG 2.4.3; Nov 2026 audit, I-06).
 *
 * On open: focus moves into the dialog — to an element marked `data-autofocus`, else to
 * whatever `autoFocus` already focused, else the first focusable control, else the dialog
 * itself (give it `tabIndex={-1}`).
 * While open: Tab and Shift+Tab cycle inside it, and Escape closes it. Only the topmost
 * dialog listens, so a dialog opened over a drawer closes on its own.
 * On close: focus goes back to the control that opened it, if that is still on the page.
 * A non-modal panel passes `{ trap: false }`: focus moves in and comes back, Tab is free.
 *
 *   const ref = useDialogFocus<HTMLDivElement>(onClose);
 *   <div ref={ref} role="dialog" aria-modal="true" tabIndex={-1}>…</div>
 */
import { useEffect, useRef, useState } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  'input:not([disabled]):not([type="hidden"])',
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
  '[contenteditable="true"]',
].join(",");

/** Open dialogs, innermost last. */
const stack: object[] = [];

function focusables(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.getClientRects().length > 0);
}

export function useDialogFocus<T extends HTMLElement>(onClose?: () => void, { trap = true }: { trap?: boolean } = {}) {
  const ref = useRef<T>(null);
  // Read during render, before React's commit can move focus (autoFocus runs in the commit).
  const [opener] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const token = {};
    stack.push(token);

    if (!root.contains(document.activeElement)) {
      const target = root.querySelector<HTMLElement>("[data-autofocus]") ?? focusables(root)[0] ?? root;
      target.focus();
    }

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return;
      if (e.key === "Escape" && close.current) {
        e.stopPropagation();
        close.current();
        return;
      }
      if (e.key !== "Tab" || !trap) return;
      const items = focusables(root);
      if (items.length === 0) {
        e.preventDefault();
        root.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (!root.contains(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && (active === first || active === root)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    // Tab can still land outside (radio groups skip their unchecked members, so the list's
    // first or last entry is not always where Tab stops): pull focus back in.
    const onFocusIn = (e: FocusEvent) => {
      if (!trap || stack[stack.length - 1] !== token) return;
      if (e.target instanceof Node && !root.contains(e.target)) (focusables(root)[0] ?? root).focus();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("focusin", onFocusIn);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("focusin", onFocusIn);
      const i = stack.lastIndexOf(token);
      if (i >= 0) stack.splice(i, 1);
      // By now the dialog has left the DOM and focus has fallen to <body>; hand it back
      // to whatever opened the dialog. If focus has deliberately gone elsewhere, leave it.
      // (StrictMode's dev-only remount runs this with the dialog still on the page: leave
      // focus where it is then.)
      const active = document.activeElement;
      if (!root.isConnected && opener?.isConnected && (!active || active === document.body)) opener.focus();
    };
  }, [opener, trap]);

  return ref;
}
