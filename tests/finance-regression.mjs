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
  const { sameFinance, backupFinance, writeFinance, FINANCE_CONFLICT, saveFinancePending, clearFinancePending, decodeFinancePending } = await import(pathToFileURL(output))
  assert.ok(sameFinance({ goals: [], startingBalance: 15 }, { startingBalance: 15, goals: [] }))
  assert.ok(!sameFinance({ transactions: [{ id: 'income' }] }, { transactions: [] }))
  assert.ok(!sameFinance({ buckets: [{ items: [{ id: 'trip' }] }] }, { buckets: [{ items: [] }] }))
  const storage = new Map()
  globalThis.localStorage = { get length() { return storage.size }, key: i => [...storage.keys()][i], getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) }
  backupFinance('user', 'local', { transactions: [{ id: 'income' }], startingBalance: 100 })
  backupFinance('user', 'local', { transactions: [{ id: 'income' }], startingBalance: 100 })
  backupFinance('user', 'local', { transactions: [] })
  assert.equal(storage.size, 2, 'snapshots preserve older data without duplicating identical copies')
  for (let i = 0; i < 30; i++) backupFinance('user', 'before_edit', { transactions: [{ id: String(i) }] })
  assert.equal(storage.size, 20, 'rolling snapshots must stay bounded on mobile browsers')
  assert.ok([...storage.values()].some(raw => raw.includes('\"29\"')), 'the newest snapshot must be retained')
  let row = { transactions: [{ id: 'original' }], goals: [], buckets: [], startingBalance: 200 }
  let version = '2026-10-13T00:00:00.000Z'
  globalThis.financeServer = () => {
    let next, expected, updatedAt, inserting = false
    const query = {
      upsert(value, options) { assert.equal(options.ignoreDuplicates, true); inserting = true; next = value.data; updatedAt = value.updated_at; return query },
      update(value) { next = value.data; updatedAt = value.updated_at; return query },
      eq(key, value) { assert.notEqual(key, 'data', 'large finance documents must never be included in URL filters'); if (key === 'updated_at') expected = value; return query },
      async select() {
        if (inserting ? row !== null : version !== expected) return { data: [], error: null }
        row = next
        version = updatedAt
        return { data: [{ data: row, updated_at: version }], error: null }
      },
    }
    return query
  }
  const original = structuredClone(row)
  const newer = { ...original, transactions: [...original.transactions, { id: 'new-income' }] }
  saveFinancePending('user', original, original)
  saveFinancePending('user', newer, original)
  clearFinancePending('user', original)
  const pendingAcrossTabs = decodeFinancePending(localStorage.getItem('finance_pending_user'))
  assert.deepEqual(pendingAcrossTabs.data, newer, 'an older tab must not clear a newer pending edit')
  assert.deepEqual(pendingAcrossTabs.base, original, 'pending edits must carry their own base independently of shared sync metadata')
  assert.equal(decodeFinancePending(JSON.stringify(original)).hasBase, false, 'legacy pending copies must not be blindly replayed')
  const originalSnapshot = { data: original, updated_at: version }
  const newerSnapshot = await writeFinance('user', newer, originalSnapshot)
  await assert.rejects(writeFinance('user', original, originalSnapshot), { message: FINANCE_CONFLICT })
  assert.deepEqual(row, newer, 'stale device must not delete newer income')
  await assert.rejects(writeFinance('user', original, null), { message: FINANCE_CONFLICT })
  assert.deepEqual(row, newer, 'migration must not overwrite an existing server record')
  const deletion = { ...newer, transactions: [] }
  await writeFinance('user', deletion, newerSnapshot)
  assert.deepEqual(row, deletion, 'intentional deletion from the current version remains supported')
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
  assert.equal(SectionContent().type, 'fieldset', 'sync failure must keep cached trips visible')
  assert.equal(SectionContent().props.disabled, true, 'cached records must not be editable during sync failure')
  globalThis.financeView.loading = true
  assert.equal(SectionContent().props['aria-busy'], true)
  globalThis.financeView.data.buckets = []
  assert.equal(SectionContent(), null, 'loading without saved records must not show a misleading empty list')
  globalThis.financeView.loading = false
  globalThis.financeView.error = null
  assert.equal(typeof SectionContent().type, 'function', 'successful sync restores the normal page')
  console.log('Finance regression checks passed: preserved snapshots, stale-write rejection, safe migration, intentional deletion, cached trips visible during sync failures.')
} finally { await rm(temp, { recursive: true, force: true }) }
