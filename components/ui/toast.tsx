'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cx } from './cx';
import * as styles from './toast.css';

const DISMISS_AFTER_MS = 8000;

type ToastProps = styles.ToastVariants & {
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
};

/**
 * A single toast. An error is announced at once (`role="alert"`); other tones wait for the
 * screen reader to finish (`role="status"`). Normally rendered by `ToastProvider`.
 */
export function Toast({ tone = 'info', children, onDismiss, className }: ToastProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(styles.toast({ tone }), className)}
    >
      <span className={styles.message}>{children}</span>
      {onDismiss ? (
        <button type="button" className={styles.dismiss} onClick={onDismiss}>
          Dismiss
        </button>
      ) : null}
    </div>
  );
}

type ToastOptions = { message: string; tone?: styles.ToastVariants['tone'] };
type ToastContextValue = { show: (options: ToastOptions) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

/** Shows a toast, for example after a Server Action fails or an optimistic update rolls back. */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>.');
  return context;
}

type Entry = ToastOptions & { id: number };

/**
 * Owns the toast list and the region that shows it. A toast dismisses itself after
 * 8 seconds, and the timer holds while the pointer or keyboard focus is on it.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const nextId = useRef(0);
  const regionRef = useRef<HTMLDivElement>(null);

  // The region is a manual popover so it sits above any open modal Dialog.
  useEffect(() => {
    const region = regionRef.current;
    region?.showPopover();
    return () => region?.hidePopover();
  }, []);

  // Top-layer order is show order, so a modal Dialog opened after the region would cover
  // it. When a toast arrives while one is open, show the region again to raise it.
  const count = entries.length;
  const previousCount = useRef(0);
  useEffect(() => {
    const grew = count > previousCount.current;
    previousCount.current = count;
    const region = regionRef.current;
    if (grew && region && document.querySelector('dialog:modal')) {
      region.hidePopover();
      region.showPopover();
    }
  }, [count]);

  const show = useCallback((options: ToastOptions) => {
    setEntries((current) => [...current, { ...options, id: nextId.current++ }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }, []);

  const value = useMemo(() => ({ show }), [show]);

  return (
    <ToastContext value={value}>
      {children}
      <div
        ref={regionRef}
        popover="manual"
        role="region"
        aria-label="Notifications"
        className={styles.region}
      >
        {entries.map((entry) => (
          <TimedToast key={entry.id} entry={entry} dismiss={dismiss} />
        ))}
      </div>
    </ToastContext>
  );
}

function TimedToast({ entry, dismiss }: { entry: Entry; dismiss: (id: number) => void }) {
  const [held, setHeld] = useState(false);
  const { id, tone, message } = entry;

  useEffect(() => {
    if (held) return;
    const timer = setTimeout(() => dismiss(id), DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [held, dismiss, id]);

  return (
    <div
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      style={{ display: 'contents' }}
    >
      <Toast tone={tone} onDismiss={() => dismiss(id)}>
        {message}
      </Toast>
    </div>
  );
}
