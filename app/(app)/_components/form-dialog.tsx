'use client';

import { useState, type ReactNode } from 'react';
import { Button } from '../../../components/ui/button';
import type { ButtonVariants } from '../../../components/ui/button.css';
import { Dialog } from '../../../components/ui/dialog';

type FormDialogProps = {
  trigger: {
    label: string;
    variant?: ButtonVariants['variant'];
    size?: ButtonVariants['size'];
    /** When the visible label is not enough alone, such as a "Remove" repeated down a list. */
    ariaLabel?: string;
  };
  title: string;
  description?: string;
  /** The form. It gets `close`, and is mounted afresh each time the dialog opens. */
  children: (close: () => void) => ReactNode;
};

/**
 * A button that opens a Dialog around a form. The form is remounted on every open, so typed
 * text and error messages from an earlier open (or a cancelled one) do not come back.
 * The Dialog itself stays mounted, which keeps the focus return to the trigger.
 */
export function FormDialog({ trigger, title, description, children }: FormDialogProps) {
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(0);
  const close = () => setOpen(false);

  return (
    <>
      <Button
        variant={trigger.variant}
        size={trigger.size}
        aria-label={trigger.ariaLabel}
        onClick={() => {
          setOpened((count) => count + 1);
          setOpen(true);
        }}
      >
        {trigger.label}
      </Button>
      <Dialog open={open} onClose={close} title={title} description={description}>
        <div key={opened}>{children(close)}</div>
      </Dialog>
    </>
  );
}
