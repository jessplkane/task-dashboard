# Follow-ups

Features deliberately left out of the first version. None is needed for the demo.

- **Custom Board columns.** Replace the fixed Status enum with a per-Project columns table. See [ADR 0001](./adr/0001-fixed-board-columns.md).
- **Members leaving a Project.** Today only the Owner can remove a Member, and a Member cannot leave on their own.
- **"My tasks" view.** A cross-Project list of Tasks assigned to the signed-in User, grouped by Deadline, as a second section on the home screen. The first version's home screen is the Project list only.
- **Board filters.** Filter a Board by Assignee and Priority.
- **Realtime updates.** Members currently see each other's changes on refresh or window focus, with last-write-wins on concurrent edits.
- **Position key rebalancing.** A Task's position key gains about one character for each Task inserted into the same gap, and nothing shortens them. Harmless at demo scale; a job that rewrites a column's keys with `generateNKeysBetween` would fix a long-lived Board.
- **Counts on the home screen from the database.** `listProjects` sends one small row per open Task so the browser can count open and Overdue Tasks. A view or RPC returning counts and Deadlines would replace it if Boards grow large.
- **Cross-column touch drag.** A committed test drives a real touch drag only inside one column, because at 375px the other columns are off screen. The "Move to…" menu is the phone path for changing column.
- **Announcer and column semantics.** The Board's live region is an unlabelled `aria-live` paragraph, and task cards are unnamed list items, so tests find them by markup. Naming them would make both easier to test and to navigate.
