import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'esbuild'

const temp = await mkdtemp(join(tmpdir(), 'finance-tests-'))
try {
  const output = join(temp, 'finance.mjs')
  await build({ entryPoints: ['src/lib/financeSync.ts'], outfile: output, bundle: true, platform: 'node', format: 'esm', plugins: [{ name: 'mock-server', setup(b) {
    b.onResolve({ filter: /^\.\/supabase$/ }, () => ({ path: 'server', namespace: 'mock' }))
    b.onLoad({ filter: /.*/, namespace: 'mock' }, () => ({ contents: 'export const supabase = { from: () => globalThis.financeServer() }' }))
  } }] })
  const {
    sameFinance, backupFinance, writeFinance, pushFinance, mergeFinance,
    FINANCE_CONFLICT, saveFinancePending, clearFinancePending, decodeFinancePending,
  } = await import(pathToFileURL(output))

  // ── Order-insensitive comparison (jsonb reorders keys) ──────────────────────
  assert.ok(sameFinance({ goals: [], startingBalance: 15 }, { startingBalance: 15, goals: [] }))
  assert.ok(!sameFinance({ transactions: [{ id: 'income' }] }, { transactions: [] }))
  assert.ok(!sameFinance({ buckets: [{ items: [{ id: 'trip' }] }] }, { buckets: [{ items: [] }] }))

  // ── Rolling local snapshots ────────────────────────────────────────────────
  const storage = new Map()
  globalThis.localStorage = { get length() { return storage.size }, key: i => [...storage.keys()][i], getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) }
  globalThis.crypto ??= (await import('node:crypto')).webcrypto
  backupFinance('user', 'local', { transactions: [{ id: 'income' }], startingBalance: 100 })
  backupFinance('user', 'local', { transactions: [{ id: 'income' }], startingBalance: 100 })
  backupFinance('user', 'local', { transactions: [] })
  assert.equal(storage.size, 2, 'snapshots preserve older data without duplicating identical copies')
  for (let i = 0; i < 30; i++) backupFinance('user', 'before_edit', { transactions: [{ id: String(i) }] })
  assert.equal(storage.size, 20, 'rolling snapshots must stay bounded on mobile browsers')
  assert.ok([...storage.values()].some(raw => raw.includes('\"29\"')), 'the newest snapshot must be retained')

  // ── Pending edits carry their own merge base ───────────────────────────────
  const base = { transactions: [{ id: 'original', amount: 20 }], goals: [], recurring: [], buckets: [], startingBalance: 200, budgets: {} }
  const newer = { ...base, transactions: [...base.transactions, { id: 'new-income', amount: 5 }] }
  saveFinancePending('user', base, base)
  saveFinancePending('user', newer, base)
  clearFinancePending('user', base)
  const pendingAcrossTabs = decodeFinancePending(localStorage.getItem('finance_pending_user'))
  assert.deepEqual(pendingAcrossTabs.data, newer, 'an older tab must not clear a newer pending edit')
  assert.deepEqual(pendingAcrossTabs.base, base, 'pending edits must carry their own base independently of shared sync metadata')
  assert.equal(decodeFinancePending(JSON.stringify(base)).hasBase, false, 'legacy pending copies must not be blindly replayed')

  // ── Three-way merge ───────────────────────────────────────────────────────
  const trip = items => ({ transactions: [], goals: [], recurring: [], buckets: [{ id: 'spain', name: 'Spain', items }], startingBalance: 0, budgets: {} })
  const shared = trip([{ id: 'metro', amount: 10 }])
  const phone = trip([{ id: 'metro', amount: 10 }, { id: 'tapas', amount: 18 }])
  const laptop = trip([{ id: 'metro', amount: 10 }, { id: 'museum', amount: 12 }])
  const both = mergeFinance(shared, phone, laptop)
  assert.deepEqual(both.buckets[0].items.map(i => i.id), ['metro', 'tapas', 'museum'], 'expenses added on two devices must both survive')

  const deletedHere = mergeFinance(shared, trip([]), shared)
  assert.deepEqual(deletedHere.buckets[0].items, [], 'a deletion this device made must stay deleted')
  const deletedThere = mergeFinance(shared, shared, trip([]))
  assert.deepEqual(deletedThere.buckets[0].items, [], 'a deletion the other device made must stay deleted')
  const editedVsDeleted = mergeFinance(shared, trip([{ id: 'metro', amount: 14 }]), trip([]))
  assert.deepEqual(editedVsDeleted.buckets[0].items, [{ id: 'metro', amount: 14 }], 'an edit outranks the other device’s delete')
  assert.deepEqual(mergeFinance(null, phone, laptop).buckets[0].items.map(i => i.id), ['metro', 'tapas', 'museum'], 'without a base nothing may be dropped')

  const sharedRecurring = { ...shared, recurring: [{ id: 'rent', amount: 900, appliedMonths: ['2026-09'] }] }
  const appliedHere = { ...sharedRecurring, recurring: [{ id: 'rent', amount: 900, appliedMonths: ['2026-09', '2026-10'] }] }
  const appliedThere = { ...sharedRecurring, recurring: [{ id: 'rent', amount: 950, appliedMonths: ['2026-09', '2026-11'] }] }
  const ledger = mergeFinance(sharedRecurring, appliedHere, appliedThere).recurring[0]
  assert.deepEqual(ledger.appliedMonths, ['2026-09', '2026-10', '2026-11'], 'applied months must union so no month is charged twice')
  assert.equal(ledger.amount, 900, 'this device’s edit wins over the other copy')
  assert.equal(mergeFinance({ ...shared, startingBalance: 0 }, { ...shared, startingBalance: 0 }, { ...shared, startingBalance: 500 }).startingBalance, 500, 'an untouched field takes the other device’s value')
  assert.equal(mergeFinance({ ...shared, startingBalance: 0 }, { ...shared, startingBalance: 300 }, { ...shared, startingBalance: 500 }).startingBalance, 300, 'a field this device edited keeps its value')

  // ── Server: conditional writes, merge-on-conflict, safe migration ──────────
  let row = structuredClone(base)
  let version = '2026-10-13T00:00:00.000Z'
  let writes = 0
  globalThis.financeServer = () => {
    const state = { mode: null, body: null, filters: {}, ignoreDuplicates: false, single: false }
    const run = async () => {
      if (state.mode === 'select') {
        const found = row === null ? null : { data: row, updated_at: version }
        return { data: state.single ? found : found ? [found] : [], error: null }
      }
      writes++
      if (state.mode === 'upsert' && row !== null && state.ignoreDuplicates) return { data: [], error: null }
      if (state.mode === 'update' && state.filters.updated_at !== version) return { data: [], error: null }
      row = state.body.data
      version = state.body.updated_at
      return { data: [{ data: row, updated_at: version }], error: null }
    }
    const query = {
      select() { state.mode ??= 'select'; return query },
      upsert(value, options) { state.mode = 'upsert'; state.body = value; state.ignoreDuplicates = !!options?.ignoreDuplicates; return query },
      update(value) { state.mode = 'update'; state.body = value; return query },
      eq(key, value) { assert.notEqual(key, 'data', 'large finance documents must never be included in URL filters'); state.filters[key] = value; return query },
      maybeSingle() { state.single = true; return query },
      then(resolve, reject) { return run().then(resolve, reject) },
    }
    return query
  }

  const original = structuredClone(row)
  const originalSnapshot = { data: original, updated_at: version }
  const newerSnapshot = await writeFinance('user', newer, originalSnapshot)
  await assert.rejects(writeFinance('user', original, originalSnapshot), { message: FINANCE_CONFLICT })
  assert.deepEqual(row, newer, 'a stale device must not delete newer income')
  await assert.rejects(writeFinance('user', original, null), { message: FINANCE_CONFLICT })
  assert.deepEqual(row, newer, 'migration must not overwrite an existing server record')

  // The stale device adds a trip expense against its old version: the write is
  // rejected once, merged with the server copy, then accepted.
  const staleEdit = { ...original, buckets: [{ id: 'spain', name: 'Spain', items: [{ id: 'churros', amount: 4 }] }] }
  writes = 0
  const push = await pushFinance('user', staleEdit, original, originalSnapshot)
  assert.ok(push.merged, 'a stale write must be merged, not refused')
  assert.deepEqual(row.buckets[0].items.map(i => i.id), ['churros'], 'the stale device’s new expense reaches the server')
  assert.deepEqual(row.transactions.map(t => t.id), ['original', 'new-income'], 'merging must keep the other device’s income')
  assert.ok(writes >= 2, 'the rejected write is retried after merging')
  assert.deepEqual(push.snapshot.data, row, 'the caller is told what the server now holds')

  // A later edit from the up-to-date snapshot still applies in one write.
  writes = 0
  const deletion = { ...push.snapshot.data, transactions: [] }
  const direct = await pushFinance('user', deletion, push.snapshot.data, push.snapshot)
  assert.equal(writes, 1, 'an up-to-date write needs no retry')
  assert.equal(direct.merged, false)
  assert.deepEqual(row.transactions, [], 'intentional deletion from the current version remains supported')

  // A row deleted on the server is re-created rather than failing forever.
  row = null
  const recreated = await pushFinance('user', deletion, deletion, { data: deletion, updated_at: version })
  assert.deepEqual(row, deletion, 'a missing server row is re-created from this device’s copy')
  assert.ok(recreated.snapshot.updated_at)

  // ── Finance pages stay usable while a sync is failing ─────────────────────
  const layoutSource = await readFile('src/layouts/AppLayout.tsx', 'utf8')
  const section = layoutSource.slice(layoutSource.indexOf('function SectionContent()'))
  const layoutOutput = join(temp, 'section.mjs')
  await build({ stdin: { contents: `
    function useFinance() { return globalThis.financeView }
    function useLocation() { return { pathname: globalThis.financePath } }
    function Outlet() {}
    function financeJsx(type, props, ...children) { return { type, props, children } }
    ${section}
    export { SectionContent }
  `, loader: 'tsx' }, outfile: layoutOutput, jsx: 'transform', jsxFactory: 'financeJsx', platform: 'node', format: 'esm' })
  const { SectionContent } = await import(pathToFileURL(layoutOutput))
  globalThis.financePath = '/finance/goals'
  globalThis.financeView = { loading: false, error: 'Network unavailable', data: { buckets: [{ id: 'spain' }], transactions: [], goals: [], recurring: [], startingBalance: 0 } }
  assert.equal(typeof SectionContent().type, 'function', 'a sync failure must not disable the Finance pages')
  globalThis.financeView.loading = true
  assert.equal(typeof SectionContent().type, 'function', 'a background refresh must not disable the Finance pages')
  globalThis.financeView.data.buckets = []
  assert.equal(SectionContent(), null, 'the first load without saved records must not show a misleading empty list')
  globalThis.financeView.loading = false
  globalThis.financeView.error = null
  assert.equal(typeof SectionContent().type, 'function', 'successful sync shows the normal page')

  // ── One malformed record must not take the Finance pages down ─────────────
  const serviceOut = join(temp, 'service.mjs')
  await build({ entryPoints: ['src/services/financeService.ts'], outfile: serviceOut, bundle: true, platform: 'node', format: 'esm' })
  const { fmtDay, fmtMonth, safeDay, fmtDecimal, monthKey } = await import(pathToFileURL(serviceOut))
  assert.equal(fmtDay('2026-10-13'), 'Oct 13, 2026')
  assert.equal(fmtDay('2026-10-13', 'MMM d'), 'Oct 13')
  assert.equal(fmtDay(''), 'No date', 'a cleared date field must render, not throw')
  assert.equal(fmtDay(undefined), 'No date')
  assert.equal(fmtDay('13/10/2026'), '13/10/2026', 'an unparseable date is shown as-is')
  assert.equal(fmtMonth('2026-10'), 'October 2026')
  assert.equal(fmtMonth('undated'), 'Undated')
  assert.equal(safeDay('', '2026-10-15'), '2026-10-15', 'a blank date falls back to today')
  assert.equal(safeDay('2026-10-13', '2026-10-15'), '2026-10-13')
  assert.equal(safeDay('2026-13-45', '2026-10-15'), '2026-10-15', 'a well-shaped but impossible date falls back too')
  assert.equal(fmtDecimal(Number.NaN), '$0.00', 'a malformed amount must not render as $NaN')
  assert.equal(monthKey(''), '')

  console.log('Finance regression checks passed: preserved snapshots, stale-write rejection, merge-on-conflict, safe migration, deletion, row re-creation, always-editable Finance pages, and malformed dates that no longer crash a page.')
} finally { await rm(temp, { recursive: true, force: true }) }
