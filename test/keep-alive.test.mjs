// The manifest: the status bar item B-Side declares but never shows, and its sidebar icon. And the
// worker's log under a repeating
// failure. A fake Orca and a fake AIMP.
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import activate, { deactivate } from '../worker.mjs'

const manifest = JSON.parse(await readFile(new URL('../orca-plugin.json', import.meta.url), 'utf8'))
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// Every setting throws: the agents' port stays closed and no agent skill file is touched.
async function start(t, request) {
  const dir = await mkdtemp(join(tmpdir(), 'bside-worker-'))
  const host = { calls: [], logs: [], handlers: new Map(), reads: 0 }
  const orca = {
    log: (m) => host.logs.push(m),
    panels: { handle: (name, fn) => host.handlers.set(name, fn) },
    settings: { get: async () => Promise.reject(new Error('no settings here')) },
    host: { has: () => false, call: async (method, params) => (host.calls.push({ method, params }), { ok: true }) }
  }
  const aimp = { request: async (cmd) => (cmd === 'state' && host.reads++, request(cmd)), close() {} }
  activate(orca, { aimp, onedrive: null, dropbox: null, queueDir: dir, agent: { statusMs: 10, port: 1 }, handlers: { playback: { dir } } })
  t.after(async () => {
    deactivate()
    await rm(dir, { recursive: true, force: true })
  })
  return host
}

test('the manifest has main and the hidden status bar item: without both, Orca does not start the worker by itself', () => {
  assert.equal(manifest.main, 'worker.mjs')
  assert.deepEqual(manifest.contributes.statusBarItems, [{ id: 'keep-alive', text: 'B-Side' }])
})

test('the status bar item is hidden on start and never shown again, while AIMP is still looked at', async (t) => {
  const playing = { running: true, state: 'playing', positionMs: 0, track: { active: true, fileName: 'C:\\m\\a.flac', title: 'Song' } }
  const host = await start(t, () => playing)
  await wait(100)
  assert.deepEqual(host.calls, [{ method: 'statusBar.update', params: { id: 'keep-alive', visible: false } }])
  // The look is what gives a cloud queue its next links while the panel is closed.
  assert.ok(host.reads >= 2, `${host.reads} looks at AIMP`)
})

test('a failure the panel repeats every second is logged once, and again after AIMP answered', async (t) => {
  let silent = true
  const host = await start(t, () => {
    if (silent) throw Object.assign(new Error('AIMP did not answer'), { code: 'aimp_timeout' })
    return { running: false }
  })
  const state = () => host.handlers.get('player.state')({})
  const logged = () => host.logs.filter((l) => l.startsWith('player.state:')).length
  for (let i = 0; i < 5; i++) await state()
  assert.equal(logged(), 1)
  silent = false
  await state()
  silent = true
  await state()
  assert.equal(logged(), 2)
})

test('the sidebar icon is B-Side\'s own record, drawn as a path Orca accepts', () => {
  const { icon } = manifest.contributes.panels[0]
  assert.equal(icon.mode, 'fill')
  assert.equal(icon.viewBox, '0 0 480 480')
  // Orca's rule: up to 4096 characters of path data that starts with M.
  assert.match(icon.path, /^M[MmLlHhVvCcSsQqTtAaZz0-9 ,.-]+$/)
  assert.ok(icon.path.length <= 4096)
})
