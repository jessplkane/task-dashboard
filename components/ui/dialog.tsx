'use client';

import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import * as styles from './dialog.css';

type DialogProps = {
  open: boolean;
  /** Called after the dialog closes for any reason, including Escape. Set `open` to false. */
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Action buttons, right-aligned under the body. */
  footer?: ReactNode;
};

const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, [tabindex]';

/**
 * A modal dialog on the native `<dialog>` element. `showModal()` makes the rest of the page
 * inert; Escape closes it; and the browser returns focus to the element that was focused
 * when it opened. Tab wraps from the last control to the first (and back) instead of
 * leaving for the browser's own UI. Always render it and drive `open`; unmounting an open
 * dialog drops that focus return.
 */
export function Dialog({ open, onClose, title, description, children, footer }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  function wrapTab(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;
    const tabbable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE),
    ).filter(
      (el) => el.tabIndex >= 0 && !el.matches(':disabled') && el.getClientRects().length > 0,
    );
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onClose={onClose}
      onKeyDown={wrapTab}
    >
      <div className={styles.header}>
        <h2 id={titleId}>{title}</h2>
        {description ? (
          <p id={descriptionId} className={styles.description}>
            {description}
          </p>
        ) : null}
      </div>
      <div className={styles.body}>{children}</div>
      {footer ? <div className={styles.footer}>{footer}</div> : null}
    </dialog>
  );
}

/**
 * Right-aligned action buttons for a `<form>` inside the Dialog's body. The `footer` prop
 * is outside the body, so a submit button there needs the `form` attribute and cannot read
 * `useFormStatus`; put the buttons in the form with this instead.
 */
export function DialogActions({ children }: { children: ReactNode }) {
  return <div className={styles.actions}>{children}</div>;
}
