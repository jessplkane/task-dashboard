# 08: Drag-and-drop and optimistic updates

## Goal

Tasks move between and within columns by pointer, touch or keyboard, and the Board updates optimistically. This is headline skills 1 and 2.

## Depends on

7.

## Scope

- Drag-and-drop for pointer and touch, and a keyboard mode (pick up, move, drop, cancel) with live-region announcements. Choose a library or build on native APIs, and record why.
- A "Move to…" menu on every Task card as the always-available alternative to dragging, which is what makes the Board usable on a phone. It changes Status and puts the Task at the bottom of the target column.
- Optimistic updates with `useOptimistic` wrapping the Server Action. On failure, roll back and show an error Toast. Concurrent moves are last-write-wins.
- The move logic is a pure reducer: move within a column, move across columns, rollback. It uses the ordering utility from task 07.
- Only the interactive Board is a client component. Keep the rest of the page on the server.

## Out of scope

Realtime. Custom columns (ADR 0001).

## Acceptance

- A move by pointer, by keyboard and by the "Move to…" menu each persist, and another Member sees the new order after a refresh.
- The UI updates before the server responds. A forced server failure rolls the Task back and shows an error.
- Keyboard-only users can move a Task between every pair of columns, and a screen reader announcement describes each step.
- On a 375px viewport, a Task can be moved with the menu alone.
- Reducer unit tests cover within-column moves, cross-column moves, moving to an empty column and rollback.
- Vitest, typecheck and lint pass.

## Handoff

Done. Typecheck, lint, Prettier and Vitest (111 tests) pass. Every Acceptance item was run against the local stack with a throwaway Playwright script (34 checks, passed on two consecutive runs; not committed, and task 10's suite should cover these flows). The existing Playwright suite was not re-run.

### Verified

- **Pointer**: a cross-column drop, a move down and a move up inside a column, a drop on an empty column and a drop where the card already is (writes nothing) each persist to the database. A second Member sees the new order after a refresh.
- **Keyboard**: one Task moved through all six column pairs (to do to in progress, in progress to done, and back, plus to do to done and back with two presses) and reordered inside a column. Escape cancels and saves nothing. Focus returns to the moved card's handle.
- **Announcements**: picking up, each new place and the drop are announced as "Picked up K. To do, position 1 of 2.", "K: In progress, position 1 of 2." and "Dropped K. …"; cancel says "Cancelled. K is back in To do, position 1 of 2."
- **Menu**: "Move to…" disables the current column, puts the Task at the bottom of the chosen one, persists, and returns focus to the moved card's menu button. At 375px with touch emulation a Task moves with the menu alone, and the drag handle is 32px square.
- **Optimistic**: with the Server Action delayed 2s the UI shows the move within a second while the database is unchanged. With the request aborted, and with the Task deleted underneath, the Task goes back and an error Toast shows.
- **Hand-crafted key**: a malformed position key is rejected by the Server Action and not stored.
- **Axe** on the Board and during a keyboard drag, light and dark: no violations.

Not exercised: a real touch drag. Playwright's mouse drives the pointer path, and the handle has `touch-action: none` so pointer events fire for touch, but I did not drive a touch screen. The menu is the phone path and is verified.

### What exists

- `lib/board.ts`: the pure move logic. `boardReducer` (a `move` to a column and index), `planMove` (the Status and key a move writes), `columnOf`, `placeOf`, `dropTarget` (keyboard), `insertionIndex` and `nearestColumn` (pointer), and the wording helpers for announcements. Unit tests in `lib/board.test.ts` cover moves within a column, across columns, into an empty column, replaying on a changed base, a Task deleted meanwhile, 300 random moves against a plain-array model, and Tasks that share a key.
- `lib/ordering.ts` gained `isOrderKey`; `lib/data/tasks.ts` gained `moveTask`; `actions.ts` gained `moveTaskAction(projectId, taskId, status, position)`. The action checks the key with `isOrderKey` (a malformed key in a column would make every later move in it throw) and revalidates the Project page and home (a move to Done changes the counts).
- `_components/board-columns.tsx`: the only client part of the Board. `board.tsx` stays a Server Component with the heading and New task; `task-card.tsx` is now a client card with a drag handle, a "Move to…" `Menu` and Edit.

### Decisions and deviations

- **Library: `@dnd-kit/core` and `@dnd-kit/sortable` 6 and 10** (the stable line, not the 0.x `@dnd-kit/react`). Chosen because it ships the keyboard sensor, the pointer sensor and the accessibility hooks (instructions, live region), which the task asks for. Native HTML5 drag-and-drop has no touch or keyboard support, and Atlassian's pragmatic-drag-and-drop leaves the keyboard mode to the app. Last release was December 2024, so it is stable rather than actively developed.
- **dnd-kit is used for the sensors and the drag overlay only; placement is mine.** The first attempt let `over` decide where a card lands, and a card dropped near the bottom of a column went to the top, because the sortable strategy and the preview disagreed about the drop area. Now a pointer drag places the card by the pointer (the column nearest it, after the cards whose centres are above it), a keyboard drag follows the drop area the sensor moves it onto, and the sortable strategy is a no-op. Both feed one preview, so the screen, the announcement and the saved move agree.
- **"Rollback" in the reducer is what `useOptimistic` does, not an action.** There is no `rollback` action: when the Server Action fails, `useOptimistic` drops the optimistic layer and the Board is the server's again. What makes that correct is that `boardReducer` never mutates its input and replays cleanly on a changed base, and the tests pin both.
- The client works out the position key (`planMove`) and sends it, so the optimistic order and the saved order are the same key. The server only validates it. Concurrent moves are last-write-wins.
- Only an empty column is a drop area. A column-sized drop area is the keyboard's first stop for ArrowLeft and ArrowUp (it starts left of and above every card), which cost an extra keypress.
- The overlay has no drop animation. The default one is 250ms long and ignored a second grab started inside it.
- The announcer is the Board's own `aria-live="assertive"` region, with dnd-kit's own announcements switched off, so every message is built from the same state the screen shows.
- The placeholder left behind is a dashed outline with `opacity: 0` content, not a faded card: a faded card fails axe's contrast check, and `opacity: 0` keeps the handle focused during a keyboard drag.

### Gotchas

- Vanilla Extract rejects `& > *` in `selectors`; a child rule needs `globalStyle` (see `cardDragging`).
- A card that changes column is a new element, so focus is lost with the old one. `BoardColumns` refocuses the handle (keyboard drop) or the menu button (menu move) after the render that moves it.
- dnd-kit's `active.rect.current.initial` is not measured yet inside `onDragStart`, so the pointer's grab offset on the card is taken on the first `onDragMove`.
- Drag events arrive faster than React renders, so the drag reads the latest preview from a ref, not from state.
- Task 09's Demo Session seeds Tasks: give them keys from `keyAfter` (or `generateNKeysBetween`), not hand-typed strings, or the Board's moves will throw on them.
