# 04: Design system

## Goal

A Vanilla Extract design system with typed tokens, light and dark themes, and the accessible primitives the app needs. This is headline skill 3.

## Depends on

1.

## Scope

- A typed theme contract (colour, space, radius, type scale, shadow, motion) in `.css.ts`. Light and dark values switch through `prefers-color-scheme` with no toggle and no flash.
- A global reset and base styles.
- Primitives as recipes with typed variants: Button, IconButton, TextInput, Textarea, Select, Dialog, Menu, Badge (for Priority and Overdue), Avatar, and Toast for action errors.
- Prefer native elements (`<dialog>`, `<select>`) before adding a dependency. If a headless library is used for Menu or Toast, record why in the Handoff.
- A dev-only showcase route that renders every primitive and variant in both themes, used for visual and automated checks.
- Visible `:focus-visible` states and a `prefers-reduced-motion` rule.

## Out of scope

Anything specific to Projects, Boards or Tasks. A theme toggle.

## Acceptance

- Every primitive has typed variants. Changing a token in the contract changes it everywhere.
- The showcase route renders in both themes (check both with the system setting or emulated media in Playwright).
- Axe reports no violations on the showcase route in either theme, including colour contrast.
- Each primitive is operable by keyboard alone. Dialog traps focus, closes on Escape, and returns focus to its trigger.
- Playwright and Vitest still pass.

## Handoff

Done. Typecheck, lint, Vitest (30 tests) and Playwright (24 tests) pass.

### What exists

All primitives are in `components/ui/`, each with its `*.css.ts` beside it. Import from the file (`components/ui/button`), not a barrel.

| File                                                        | Provides                                                                                                                                                        |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `theme.css.ts`                                              | `vars`, the typed contract. Light values define its shape; `dark` must supply every `color` and `shadow` key or typecheck fails.                                |
| `global.css.ts`                                             | Reset, base type, the global `:focus-visible` ring, the `prefers-reduced-motion` rule, and scroll lock under an open `dialog`.                                  |
| `button.tsx`                                                | `Button` (`variant` primary, secondary, ghost, danger; `size` sm, md; `loading`) and `IconButton` (required `label`).                                           |
| `text-input.tsx`, `textarea.tsx`, `select.tsx`, `field.tsx` | Each takes a required `label`, optional `hint` and `error`, and wires `aria-describedby` and `aria-invalid`. `Select` is native.                                |
| `badge.tsx`                                                 | `tone` neutral, low, medium, high (Priority; neutral is None) and overdue.                                                                                      |
| `avatar.tsx` with `lib/avatar.ts`                           | Initials and a stable tone from the display name. `decorative` hides it from assistive technology.                                                              |
| `dialog.tsx`                                                | Controlled `<Dialog open onClose title description footer>` on native `<dialog>`, and `DialogActions` for buttons inside a form in the body (added in task 05). |
| `menu.tsx`                                                  | `<Menu label items iconOnly>` with data-driven `items` (`id`, `label`, `onSelect`, `disabled`, `destructive`).                                                  |
| `toast.tsx`                                                 | `ToastProvider` (mounted in `app/layout.tsx`), `useToast().show({ message, tone })`, and the presentational `Toast`.                                            |
| `submit-button.tsx`                                         | `SubmitButton`: a `Button` for use inside a `<form action>` that shows busy while the action runs (added in task 05).                                           |

- `/showcase` renders every primitive and variant. It is on in `next dev`, and in a production build only with `SHOWCASE=1` set for both build and server (`lib/showcase.ts`). Playwright sets it in `webServer.env`; Netlify does not, so the deployed site has no such page. Without the flag the proxy sends signed-out requests to sign-in as for any other path, and signed-in requests get a 404.
- Themes follow `prefers-color-scheme` through a CSS media query, plus `viewport.colorScheme` in `app/layout.tsx`. No script, so no flash.
- `e2e/design-system.spec.ts` runs axe (WCAG 2 A/AA, 2.1, 2.2 AA tags) on the showcase in both themes, also with the Dialog, a Menu and toasts open. It also covers keyboard behaviour for Dialog and Menu, focus rings, reduced motion, and that a token override reaches a primitive.

### Deviations and decisions

- **No headless library.** Native `<dialog>`, `<select>` and the `popover` attribute covered every requirement, so no dependency was added. The only new dev dependency is `@axe-core/playwright`.
- **Menu** is the WAI-ARIA menu button pattern, hand-written on `popover="auto"`: the browser gives top-layer rendering (no clipping by a column's `overflow`), light dismiss and Escape. `Menu` adds placement (fixed position from the trigger, flipped above or clamped to fit), arrow, Home and End keys, and focus return. Typeahead is not implemented.
- **Dialog** adds its own Tab wrap. A native modal makes the page inert but lets Tab leave for the browser's UI, which does not meet "traps focus".
- **Toast region** is a `popover="manual"` so it renders above a modal Dialog's backdrop. Top-layer order is show order, so `ToastProvider` re-shows the region when a toast arrives while a modal is open. A modal makes the region inert, so a toast shown over a Dialog cannot be dismissed by hand; it dismisses itself after 8 seconds. The timer pauses on hover and focus.
- The theme contract moved from `app/theme.css.ts` to `components/ui/theme.css.ts` and its token names changed (`space.sm` and `space.md` now mean 0.5rem and 0.75rem; `color.accent` became `color.accent.bg`). The sign-in page and its Google button were migrated to `Button`; their local button and spinner styles are gone.
- `playwright.config.ts` reads `PORT` (default 3000), so the suite can run while another server holds 3000.

### Gotchas

- `Menu`, `Dialog` and `Toast` are Client Components. Do not pass a function from a Server Component into `Toast`'s `onDismiss` or `Menu`'s `items`; build them in a Client Component, as `app/showcase/_components/interactive-demos.tsx` does.
- `Dialog` must stay mounted and be driven by `open`. Unmounting an open one drops the browser's focus return.
- `Menu` items are not focusable when `disabled`, so arrow keys skip them.
- A Playwright test that presses keys right after `goto` can run before hydration. Wait for `networkidle` first (`openShowcase` in the spec does).
- Colour pairs were checked against 4.5:1 for text and 3:1 for `borderStrong` and `focusRing` when the palette was chosen. Axe checks rendered text only, so recheck non-text contrast by hand when changing those tokens.
- With `CI` set, Playwright refuses to reuse a server already on the port; use `PORT=3100` or unset `CI`.
