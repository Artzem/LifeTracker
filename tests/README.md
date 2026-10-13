Run from the repository root after installing the locked dependencies:

```sh
npm ci
npm run build
node tests/planner-regression.mjs
node tests/finance-regression.mjs
node tests/qa-server.mjs
```

The QA server at http://127.0.0.1:5175/dashboard uses a fake signed-in user and an in-memory Supabase API. It never reads or modifies production records. It provides a legacy weekly task, a month task spanning five rows, an overdue custom task, and an existing finance transaction.

Check task creation/editing, Academic class selection, custom dates, completion/reopening, category/class filters and collapsible groups. Navigate to Weekly and back; data should remain synchronized. In Settings, add/rename/recolor/remove classes and check historical tasks retain their labels and colors. Use the app switcher to open Finance, add/edit/delete transactions, and switch between Finances, Transactions and Trips & Events without refreshing.

For sync failure recovery, set `window.qaFailFinance = true` in the test browser, create a finance record, and confirm the error offers Retry. Set it back to false and retry; the locally retained record should sync without losing the original transaction. The fixture resets on a full reload; SPA navigation retains it.

Before deploying to Supabase, run `supabase/migrations/20261012_user_kv.sql` through the Supabase SQL editor or your migration workflow. It creates the existing app's missing KV schema if needed, enforces per-user access, and enables subscriptions without deleting records. Task metadata uses a versioned envelope in the existing recurrence field; the service restores the original recurrence/planner payload when reading it.

Finance writes use the server's `updated_at` version as an atomic condition. Stale writes pause instead of replacing another device's document. Failed edits stay in `finance_pending_<userId>` across reloads. A rolling history (up to 20 snapshots or 2 MiB) is retained per browser; current and pending data are separate. Download backup exports finance records only. Use server copy preserves the previous local and pending copies before accepting remote data. No additional SQL migration is required for these client changes.

Weekly schedule supports Week and Month views, including timed tasks. Test older class titles without classification metadata (and course titles omitting the W suffix), Academic/class filters, distinct class colors, month navigation, and cross-month task spans. The fixture includes MADR 3012 and SPAN 1001 schedule entries.
