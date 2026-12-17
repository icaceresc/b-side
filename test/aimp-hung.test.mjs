// How B-Side behaves when AIMP stops answering, and when it is closed. The AIMP here is a fake: it
// proves what B-Side sends, not why a real AIMP hangs.
import assert from 'node:assert/strict'
import { basename, dirname, join } from 'node:path'
import { test } from 'node:test'
import { createHandlers } from '../src/player.mjs'

const DIR = 'C:\\Users\\me\\AppData\\Local\\B-Side\\queue'
const TRACKS = Array.from({ length: 60 }, (_, i) => ({ id: `t${i + 1}`, albumId: i < 4 ? 'a1' : 'a2', disc: 1, number: i + 1, path: `C:\\Users\\me\\Music\\${i + 1}.flac` }))
const IDS = TRACKS.map((t) => t.id)
const fail = (code) => Object.assign(new Error(code), { code })

function fakeFs() {
  const files = new Map()
  return {
    files,
    async mkdir() {},
    async writeFile(p, text) {
      files.set(p, text)
    },
    async readFile(p) {
      if (!files.has(p)) throw fail('ENOENT')
      return files.get(p)
    },
    async rename(from, to) {
      files.set(to, files.get(from))
      files.delete(from)
    },
    async readdir(dir) {
      return [...files.keys()].filter((p) => dirname(p) === dir).map((p) => basename(p))
    },
    async stat(p) {
      if (!files.has(p)) throw fail('ENOENT')
      return { mtimeMs: 0, size: files.get(p).length }
    },
    async unlink(p) {
      files.delete(p)
    }
  }
}

/**
 * AIMP through the helper. `closed`: it is not running, so state says so, controls fail, and a file
 * handed to it starts it. `hung`: state and controls time out, yet Windows still starts an AIMP.exe
 * for every file handed over (`launches` counts each file handed over, hung or not).
 */
function world({ closed = false } = {}) {
  const fs = fakeFs()
  const aimp = { closed, hung: false, list: [], at: 0, mute: false, launches: 0, onFile: null, clock: 1000, hungUntil: 0, hungAfterReads: null }
  const silent = () => aimp.hung || aimp.clock < aimp.hungUntil
  const request = async (cmd, args = {}) => {
    aimp.clock += 5
    if (cmd === 'openFile' || cmd === 'insertFile') {
      aimp.launches++
      if (!silent()) {
        if (cmd === 'openFile') Object.assign(aimp, { closed: false, list: [args.path], at: 0 })
        else aimp.list.push(...fs.files.get(args.path).split('\n').filter((l) => l && !l.startsWith('#')))
      }
      aimp.onFile?.(cmd)
      return 'store'
    }
    if (cmd === 'state' && aimp.hungAfterReads !== null && aimp.hungAfterReads-- === 0) aimp.hung = true
    if (silent()) throw fail('aimp_timeout')
    if (cmd === 'state') {
      if (aimp.closed) return { running: false }
      const file = aimp.list[aimp.at]
      return { running: true, state: file ? 'playing' : 'stopped', positionMs: 0, mute: aimp.mute, shuffle: false, track: file ? { active: true, fileName: file } : { active: false } }
    }
    if (aimp.closed) throw fail('aimp_closed')
    if (cmd === 'next') aimp.at = Math.min(aimp.list.length - 1, aimp.at + 1)
    if (cmd === 'previous') aimp.at = Math.max(0, aimp.at - 1)
    if (cmd === 'mute') aimp.mute = args.on
    return true
  }
  let opened = 0
  const handlers = createHandlers({
    aimp: { request, close() {} },
    now: () => aimp.clock,
    launch: () => (opened++, 'store'),
    resolveTracks: async (ids) => TRACKS.filter((t) => ids.includes(t.id)),
    albumTracks: async (id) => TRACKS.filter((t) => t.albumId === id),
    playback: {
      dir: DIR,
      fs,
      now: () => aimp.clock,
      sleep: async (ms) => {
        aimp.clock += ms
      }
    }
  })
  return { aimp, fs, handlers, opened: () => opened, run: (name, input) => handlers[name](input) }
}

const hung = (e) => e.code === 'aimp_hung'

test('a hung AIMP is handed no file, however often play is pressed, and B-Side says it is not responding', async () => {
  const w = world()
  await w.run('player.playTracks', { trackIds: IDS.slice(0, 3) })
  w.aimp.launches = 0
  w.aimp.hung = true
  const presses = [
    ['player.playTracks', { trackIds: IDS }],
    ['player.playAlbum', { albumId: 'a1', trackId: 't3' }],
    ['player.enqueue', { trackIds: ['t9'], mode: 'end' }],
    ['player.enqueue', { trackIds: ['t9'], mode: 'next' }],
    ['player.playTracks', { trackIds: IDS }]
  ]
  await Promise.all(presses.map(([name, input]) => assert.rejects(w.run(name, input), hung, name)))
  await assert.rejects(w.run('aimp.open'), hung)
  assert.equal(w.aimp.launches, 0)
  assert.equal(w.opened(), 0)
})

test('AIMP that stops answering after the first file gets no second one', async () => {
  const w = world()
  // It answers the one read that shows it plays the opened file, then stops.
  w.aimp.onFile = () => {
    w.aimp.onFile = null
    w.aimp.hungAfterReads = 1
  }
  await assert.rejects(w.run('player.playTracks', { trackIds: IDS }), hung)
  assert.equal(w.aimp.launches, 1)
})

test('AIMP that stops answering after the first append of a long list gets no other, and the play says so', async () => {
  const w = world()
  w.aimp.onFile = (cmd) => {
    if (cmd === 'insertFile') w.aimp.hung = true
  }
  await assert.rejects(w.run('player.playTracks', { trackIds: IDS }), hung)
  assert.equal(w.aimp.launches, 2)
})

test('AIMP busy for a few seconds is not a hung one: the play goes through', async () => {
  const w = world()
  w.aimp.hungUntil = w.aimp.clock + 5000
  await w.run('player.playTracks', { trackIds: IDS.slice(0, 3) })
  assert.equal(w.aimp.list.length, 3)
})

test('the panel\'s state says AIMP is not responding after 8 s of silence, and recovers when it answers', async () => {
  const w = world()
  w.aimp.hung = true
  await assert.rejects(w.run('player.state'), { code: 'aimp_timeout' })
  w.aimp.clock += 9000
  await assert.rejects(w.run('player.state'), hung)
  w.aimp.hung = false
  assert.equal((await w.run('player.state')).running, true)
  w.aimp.hung = true
  await assert.rejects(w.run('player.state'), { code: 'aimp_timeout' })
})

test('Open AIMP still starts a closed AIMP', async () => {
  const w = world({ closed: true })
  assert.deepEqual(await w.run('aimp.open'), { started: 'store' })
})

test('with AIMP closed, an album starts at the chosen track', async () => {
  const w = world({ closed: true })
  await w.run('player.playAlbum', { albumId: 'a1', trackId: 't3' })
  assert.equal(w.aimp.list[w.aimp.at], TRACKS[2].path)
  assert.equal(w.aimp.mute, false)
})
