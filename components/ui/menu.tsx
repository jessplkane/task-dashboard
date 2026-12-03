'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button, IconButton } from './button';
import type { ButtonVariants } from './button.css';
import { cx } from './cx';
import * as styles from './menu.css';

export type MenuItem = {
  id: string;
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  destructive?: boolean;
};

type MenuProps = {
  /** Names the menu for assistive technology, and the trigger too when `iconOnly`. */
  label: string;
  items: MenuItem[];
  /** The trigger's content: text, or an icon when `iconOnly`. */
  children: ReactNode;
  /**
   * The accessible name of a text trigger, for when its text alone is ambiguous, as with a
   * "Move to…" button on every card. It must begin with the visible text.
   */
  triggerLabel?: string;
  iconOnly?: boolean;
  variant?: ButtonVariants['variant'];
  size?: ButtonVariants['size'];
};

/**
 * An action menu (WAI-ARIA menu button pattern) on the native `popover` attribute. The
 * browser provides top-layer rendering, light dismiss and Escape; this adds placement and
 * the keyboard model:
 *
 * - On the trigger: Enter, Space or click opens and focuses the first item; ArrowDown does
 *   the same; ArrowUp focuses the last.
 * - In the menu: ArrowUp and ArrowDown move with wrap-around, Home and End jump, Escape
 *   closes and returns focus to the trigger, Tab closes and moves on, and choosing an
 *   item runs it, closes the menu and returns focus to the trigger.
 */
export function Menu({
  label,
  triggerLabel,
  items,
  children,
  iconOnly = false,
  variant,
  size,
}: MenuProps) {
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const focusOnOpen = useRef<'first' | 'last'>('first');
  const [open, setOpen] = useState(false);

  const enabledItems = () =>
    Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );

  function place() {
    const menu = menuRef.current;
    const trigger = triggerRef.current;
    if (!menu || !trigger) return;
    const anchor = trigger.getBoundingClientRect();
    const box = menu.getBoundingClientRect();
    const gap = 4;
    const edge = 8;
    const below = anchor.bottom + gap;
    const above = anchor.top - gap - box.height;
    const top = below + box.height > window.innerHeight - edge && above >= edge ? above : below;
    const left = Math.max(edge, Math.min(anchor.left, window.innerWidth - box.width - edge));
    menu.style.top = `${top}px`;
    menu.style.left = `${left}px`;
    menu.style.visibility = 'visible';
  }

  function focusItem(which: 'first' | 'last') {
    const list = enabledItems();
    list[which === 'first' ? 0 : list.length - 1]?.focus();
  }

  // Close when the page moves under a menu that is placed in viewport coordinates.
  useEffect(() => {
    if (!open) return;
    const close = (event: Event) => {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) return;
      menuRef.current?.hidePopover();
    };
    window.addEventListener('resize', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('resize', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [open]);

  function onTriggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const which = event.key === 'ArrowDown' ? 'first' : 'last';
    if (menuRef.current?.matches(':popover-open')) {
      focusItem(which);
    } else {
      focusOnOpen.current = which;
      menuRef.current?.showPopover();
    }
  }

  function onMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const list = enabledItems();
    const index = list.indexOf(document.activeElement as HTMLElement);
    switch (event.key) {
      case 'ArrowDown':
        list[(index + 1) % list.length]?.focus();
        break;
      case 'ArrowUp':
        list[(index - 1 + list.length) % list.length]?.focus();
        break;
      case 'Home':
        list[0]?.focus();
        break;
      case 'End':
        list[list.length - 1]?.focus();
        break;
      case 'Tab':
        // Close, and let the browser carry on to the next element in the page.
        menuRef.current?.hidePopover();
        return;
      default:
        return;
    }
    event.preventDefault();
  }

  function choose(item: MenuItem) {
    menuRef.current?.hidePopover();
    triggerRef.current?.focus();
    item.onSelect();
  }

  const triggerProps = {
    ref: triggerRef,
    'aria-haspopup': 'menu' as const,
    'aria-expanded': open,
    'aria-controls': menuId,
    // Declarative toggle: the browser handles a click on the trigger while the menu is open.
    popoverTarget: menuId,
    onKeyDown: onTriggerKeyDown,
  };

  return (
    <>
      {iconOnly ? (
        <IconButton label={label} variant={variant} size={size} {...triggerProps}>
          {children}
        </IconButton>
      ) : (
        <Button
          variant={variant ?? 'secondary'}
          size={size}
          aria-label={triggerLabel}
          {...triggerProps}
        >
          {children}
        </Button>
      )}
      <div
        ref={menuRef}
        id={menuId}
        popover="auto"
        role="menu"
        aria-label={label}
        className={styles.menu}
        onKeyDown={onMenuKeyDown}
        onToggle={(event) => {
          const menu = event.currentTarget;
          if (event.newState === 'open') {
            setOpen(true);
            place();
            focusItem(focusOnOpen.current);
            focusOnOpen.current = 'first';
          } else {
            setOpen(false);
            menu.style.visibility = '';
            // Escape and light dismiss leave focus nowhere useful; send it back to the trigger.
            const active = document.activeElement;
            if (!active || active === document.body || menu.contains(active)) {
              triggerRef.current?.focus();
            }
          }
        }}
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            role="menuitem"
            tabIndex={-1}
            disabled={item.disabled}
            className={cx(styles.item, item.destructive && styles.itemDestructive)}
            onClick={() => choose(item)}
          >
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
