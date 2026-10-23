Run from the repository root after installing the locked dependencies:

```sh
npm ci
npm run build
node tests/planner-regression.mjs
node tests/finance-regression.mjs
node tests/habits-regression.mjs
node tests/qa-server.mjs
```

The QA server at http://127.0.0.1:5175/dashboard uses a fake signed-in user and an in-memory Supabase API. It never reads or modifies production records. It provides a legacy weekly task, a month task spanning five rows, an overdue custom task, and an existing finance transaction.

Check task creation/editing, Academic class selection, custom dates, completion/reopening, category/class filters and collapsible groups. Navigate to Weekly and back; data should remain synchronized. In Settings, add/rename/recolor/remove classes and check historical tasks retain their labels and colors. Use the app switcher to open Finance, add/edit/delete transactions, and switch between Finances, Transactions and Trips & Events without refreshing.

For sync failure recovery, set `window.qaFailFinance = true` in the test browser, create a finance record, and confirm the error offers Retry. Set it back to false and retry; the locally retained record should sync without losing the original transaction. The fixture resets on a full reload; SPA navigation retains it.

Before deploying to Supabase, run `supabase/migrations/20261012_user_kv.sql` through the Supabase SQL editor or your migration workflow. It creates the existing app's missing KV schema if needed, enforces per-user access, and enables subscriptions without deleting records. Task metadata uses a versioned envelope in the existing recurrence field; the service restores the original recurrence/planner payload when reading it.

Finance writes use the server's `updated_at` version as an atomic condition. A rejected (stale) write is not refused: the document is three-way merged with the server copy — base, this device, the server — and written again, so records added on two devices both survive and a delete is only replayed when the base proves the record was there. Edits are never blocked by a failed sync or an in-flight load; they stay in `finance_pending_<userId>` across reloads and are replayed on the next load, focus or reconnect. A rolling history (up to 20 snapshots or 2 MiB) is retained per browser; current and pending data are separate. Download backup exports finance records only. Use server copy preserves the previous local and pending copies before accepting remote data. No additional SQL migration is required for these client changes.

For the merge path, open the app in two browser profiles, add a different trip expense in each while both are loaded, then reload: each copy should end up with both expenses. For failure recovery, set `window.qaFailFinance = true`, add an expense (it must still appear and stay editable), then set it back to false and use Retry now.

Classes come from the saved list in `user_kv.academic_classes`, not from the tasks. Course codes written in a task title (MADR3012, CSCI 4511W, MADR-3801W) are discovered and offered as classes: they appear in every picker, filter and tag immediately, and Settings → Academic classes has one button that saves them and writes the class onto the tasks that only named it in their title. Removing a class archives it, and an archived class is never rediscovered. Check that filtering by a discovered class shows exactly its tasks in both Week and Month view, that a new planned task titled "(SPAN1001) reading" defaults to Academic with that class selected, and that picking a category by hand still overrides the guess.

Weekly schedule supports Week and Month views, including timed tasks. Test older class titles without classification metadata (and course titles omitting the W suffix), Academic/class filters, distinct class colors, month navigation, and cross-month task spans. The fixture includes MADR 3012 and SPAN 1001 schedule entries.

Habits & Streaks live in `user_kv.daily_habits` (one document: categories, checklist items, notes, timezone and a per-category day log). Each day's `done` flag is fixed when the day is checked, so editing a checklist only re-evaluates today. A streak counts back from today if today is done, otherwise from yesterday, so an unfinished today never breaks it. The page writes to `habits_<userId>` in localStorage first; a failed sync stays pending and is resent on focus, reconnect or the next load. In the QA browser, check two categories and confirm each streak moves independently, reload to see checkmarks and notes persist, and change the timezone to one where the date differs to see a fresh checklist.
