import assert from 'node:assert/strict'
import { basename, dirname, join } from 'node:path'
import { test } from 'node:test'
import { createPlayback, MAX_TRACKS, playbackArgs, playlistText, queueDir } from '../src/playback.mjs'
import { createHandlers } from '../src/player.mjs'

const DIR = 'C:\\Users\\me\\AppData\\Local\\B-Side\\queue'
const ROOT = 'C:\\Users\\me\\Music\\Hi-Fi Collection'
const ELSEWHERE = 'C:\\elsewhere\\song.flac'

const track = (id, album, disc, number, file) => ({ id, albumId: album, disc, number, path: `${ROOT}\\${file}` })
const ALBUM = [
  track('t3', 'a1', 1, 3, 'Fishmans\\空中キャンプ\\03 Slow Days.flac'),
  track('t1', 'a1', 1, 1, 'Fishmans\\空中キャンプ\\01 ずっと前.flac'),
  track('t5', 'a1', 2, 1, 'Fishmans\\空中キャンプ\\2-01 Bonus.flac'),
  track('t2', 'a1', 1, 2, 'Fishmans\\空中キャンプ\\02 Baby Blue.flac')
]
const OTHER = [track('r1', 'a2', 1, 1, 'Rosalía\\MOTOMAMI +\\01 SAOKO.flac'), track('r2', 'a2', 1, 2, "10cc\\The Original Soundtrack\\02 I'm Not In Love.flac")]
const ALL = [...ALBUM, ...OTHER]
const paths = (...ids) => ids.map((id) => ALL.find((t) => t.id === id).path)

function fakeFs() {
  const files = new Map()
  let busy = 0
  return {
    files,
    set busy(n) {
      busy = n
    },
    async mkdir() {},
    async writeFile(p, text) {
      files.set(p, { text, mtimeMs: 1000 })
    },
    async rename(from, to) {
      if (busy > 0) {
        busy--
        throw Object.assign(new Error('busy'), { code: 'EBUSY' })
      }
      files.set(to, files.get(from))
      files.delete(from)
    },
    async readdir(dir) {
      return [...files.keys()].filter((p) => dirname(p) === dir).map((p) => basename(p))
    },
    async stat(p) {
      if (!files.has(p)) throw Object.assign(new Error('missing'), { code: 'ENOENT' })
      return { mtimeMs: files.get(p).mtimeMs }
    },
    async unlink(p) {
      files.delete(p)
    }
  }
}

/**
 * A fake helper and AIMP, as measured on AIMP 4.60: "open" on an audio file replaces the playing
 * list with that file and plays it (AIMP's "Add to empty playlist 'Default'"); /INSERT of a
 * playlist appends its tracks. `lag` state reads pass before an open takes effect, the first of
 * them reading "stopped" as AIMP does while it switches files.
 */
function fakeAimp(fs, { playing = null, state = 'playing', positionMs = 0, lag = 0, extra = {} } = {}) {
  const calls = []
  const s = { file: playing, state, positionMs, list: playing ? [playing] : [], at: 0, mute: false, shuffle: false, ...extra }
  let pending = null
  const call = async (cmd, args = {}) => {
    calls.push({ cmd, args })
    if (cmd === 'state') {
      if (pending && pending.reads-- <= 0) {
        Object.assign(s, { file: pending.path, state: 'playing', positionMs: 0, list: [pending.path], at: 0 })
        pending = null
      }
      const shown = pending && pending.reads === lag - 1 ? { ...s, state: 'stopped' } : s
      return shown.file ? { running: true, state: shown.state, positionMs: shown.positionMs, mute: s.mute, shuffle: s.shuffle, track: { active: true, fileName: shown.file } } : { running: true, state: 'stopped', mute: s.mute, shuffle: s.shuffle, track: { active: false } }
    }
    if (cmd === 'openFile') {
      pending = { path: args.path, reads: lag }
      return 'store'
    }
    if (cmd === 'insertFile') {
      s.list.push(...fs.files.get(args.path).text.split('\n').filter((l) => l && !l.startsWith('#')))
      return 'store'
    }
    // Next/Previous move through the playing list (AIMP's playing playlist), as measured.
    if (cmd === 'next' || cmd === 'previous') {
      if (s.leaves) {
        s.file = ELSEWHERE
        return true
      }
      s.at = Math.max(0, Math.min(s.list.length - 1, s.at + (cmd === 'next' ? 1 : -1)))
      Object.assign(s, { file: s.list[s.at], positionMs: 0 })
    }
    if (cmd === 'mute') s.mute = args.on
    if (cmd === 'shuffle') s.shuffle = args.on
    if (cmd === 'seek') s.positionMs = args.positionMs
    if (cmd === 'pause') s.state = s.state === 'paused' ? 'playing' : 'paused'
    return true
  }
  return { calls, call, s, cmds: (all = false) => calls.map((c) => c.cmd).filter((c) => all || c !== 'state') }
}

function setup(opts = {}) {
  const fs = fakeFs()
  const aimp = fakeAimp(fs, opts)
  let clock = 5000
  const playback = createPlayback({
    call: aimp.call,
    resolveTracks: async (ids) => (opts.tracks ?? ALL).filter((t) => ids.includes(t.id)),
    albumTracks: async (id) => ALL.filter((t) => t.albumId === id),
    dir: DIR,
    fs,
    now: () => (clock += 10),
    sleep: async (ms) => {
      clock += ms
    },
    random: () => 'r'
  })
  return { fs, aimp, playback }
}

test('playback arguments are checked before anything is written', () => {
  const invalid = (name, input) => assert.throws(() => playbackArgs(name, input), (e) => e.code === 'invalid', JSON.stringify(input))
  invalid('playAlbum', {})
  invalid('playAlbum', { albumId: '' })
  invalid('playAlbum', { albumId: 7 })
  invalid('playAlbum', { albumId: 'a1', trackId: 3 })
  invalid('playAlbum', { albumId: 'x'.repeat(201) })
  invalid('playAlbum', null)
  assert.deepEqual(playbackArgs('playAlbum', { albumId: 'a1' }), { albumId: 'a1', trackId: null })
  assert.deepEqual(playbackArgs('playAlbum', { albumId: 'a1', trackId: null }), { albumId: 'a1', trackId: null })
  invalid('playTracks', { trackIds: [] })
  invalid('playTracks', { trackIds: 't1' })
  invalid('playTracks', { trackIds: ['t1', 2] })
  invalid('playTracks', { trackIds: Array(MAX_TRACKS + 1).fill('t1') })
  invalid('playTracks', { trackIds: ['t1'], startIndex: 1 })
  invalid('playTracks', { trackIds: ['t1'], startIndex: -1 })
  invalid('playTracks', { trackIds: ['t1', 't2'], startIndex: 0.5 })
  assert.deepEqual(playbackArgs('playTracks', { trackIds: ['t1', 't2'] }), { trackIds: ['t1', 't2'], startIndex: 0 })
  invalid('enqueue', { trackIds: ['t1'] })
  invalid('enqueue', { trackIds: ['t1'], mode: 'first' })
  assert.deepEqual(playbackArgs('enqueue', { trackIds: ['t1'], mode: 'end' }), { trackIds: ['t1'], mode: 'end' })
  invalid('shuffle', {})
})

test('the playlist is extended M3U with one absolute path per line, LF, no BOM', () => {
  const text = playlistText(paths('t1', 'r2'))
  assert.equal(text, `#EXTM3U\n${paths('t1')[0]}\n${paths('r2')[0]}\n`)
  assert.equal(text.charCodeAt(0), 0x23)
})

test('playlist files live in LOCALAPPDATA\\B-Side\\queue', () => {
  assert.equal(queueDir({ LOCALAPPDATA: 'C:\\L' }), join('C:\\L', 'B-Side', 'queue'))
})

test('playAlbum loads the whole album and starts at the chosen track, so Previous reaches the ones before', async () => {
  const { aimp, playback } = setup()
  assert.deepEqual(await playback.playAlbum({ albumId: 'a1', trackId: 't3' }), { ok: true })
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 't3', 't5'))
  assert.equal(aimp.s.file, paths('t3')[0])
  assert.equal(aimp.s.positionMs, 0)
  // Muted while it steps from the first track with Next, then back to how it was.
  assert.deepEqual(aimp.cmds(), ['mute', 'openFile', 'insertFile', 'next', 'next', 'seek', 'mute'])
  assert.equal(aimp.s.mute, false)
  await playback.playAlbum({ albumId: 'a1', trackId: 't1' })
  assert.deepEqual(aimp.cmds().slice(7), ['openFile', 'insertFile']) // the first track: nothing to step over
  await playback.playAlbum({ albumId: 'a1' })
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 't3', 't5')) // 01 ずっと前, as is
})

test('the rest of the queue is appended only once AIMP plays the first track', async () => {
  const { aimp, playback } = setup({ playing: ELSEWHERE, lag: 5 })
  await playback.playTracks({ trackIds: ['t1', 't2'] })
  // Appended earlier, it would have gone to the playlist that was playing before.
  assert.deepEqual(aimp.s.list, paths('t1', 't2'))
  const all = aimp.cmds(true)
  assert.ok(all.slice(all.indexOf('openFile'), all.indexOf('insertFile')).filter((c) => c === 'state').length > 5)
})

test('a one-track queue appends nothing', async () => {
  const { aimp, playback } = setup()
  await playback.playTracks({ trackIds: ['r2'] })
  assert.deepEqual(aimp.cmds(), ['openFile'])
})

test('playAlbum refuses an unknown album or a track from another album', async () => {
  const { aimp, playback } = setup()
  await assert.rejects(playback.playAlbum({ albumId: 'nope' }), (e) => e.code === 'invalid')
  await assert.rejects(playback.playAlbum({ albumId: 'a1', trackId: 'r1' }), (e) => e.code === 'invalid')
  assert.equal(aimp.calls.length, 0)
})

test('playTracks loads every track it knows, in the order asked, and starts at startIndex', async () => {
  const { aimp, playback } = setup()
  await playback.playTracks({ trackIds: ['r2', 'gone', 't1', 'r1'], startIndex: 1 })
  // 'gone' left the library: it starts at the next track it still has.
  assert.deepEqual(aimp.s.list, paths('r2', 't1', 'r1'))
  assert.equal(aimp.s.file, paths('t1')[0])
  await assert.rejects(playback.playTracks({ trackIds: ['gone'] }), (e) => e.code === 'invalid')
})

test('playing the track already playing waits for AIMP to restart it', async () => {
  const { aimp, playback } = setup({ playing: paths('t1')[0], positionMs: 90000, lag: 4 })
  await playback.playTracks({ trackIds: ['t1', 't2'] })
  assert.deepEqual(aimp.s.list, paths('t1', 't2'))
  const all = aimp.cmds(true)
  assert.ok(all.slice(all.indexOf('openFile'), all.indexOf('insertFile')).filter((c) => c === 'state').length > 4)
})

test('AIMP never playing the opened track is a timeout, and nothing is appended', async () => {
  const { aimp, playback } = setup({ playing: ELSEWHERE, lag: Infinity })
  await assert.rejects(playback.playTracks({ trackIds: ['t1', 't2'] }), (e) => e.code === 'aimp_timeout')
  assert.equal(aimp.cmds().includes('insertFile'), false)
})

test('paths that could break a playlist line or the helper are never used', async () => {
  const tracks = [
    { id: 'q', path: 'C:\\a\\"x".flac' },
    { id: 'n', path: 'C:\\a\\x.flac\nC:\\evil.flac' },
    { id: 'r', path: 'music\\x.flac' },
    { id: 'ok', path: '\\\\nas\\music\\x.flac' },
    { id: 'ok2', path: 'D:\\m\\y.flac' }
  ]
  const { aimp, playback } = setup({ tracks })
  await playback.playTracks({ trackIds: ['q', 'n', 'r', 'ok', 'ok2'] })
  assert.deepEqual(aimp.s.list, ['\\\\nas\\music\\x.flac', 'D:\\m\\y.flac'])
})

test('a playlist file is written aside and renamed, retrying while Windows reports it busy', async () => {
  const { fs, aimp, playback } = setup()
  fs.busy = 2
  await playback.playTracks({ trackIds: ['t1', 't2'] })
  assert.deepEqual(aimp.s.list, paths('t1', 't2'))
  assert.deepEqual([...fs.files.keys()].filter((k) => k.endsWith('.tmp')), [])
  fs.busy = 9
  await assert.rejects(playback.playTracks({ trackIds: ['t2', 't3'] }), (e) => e.code === 'aimp_error')
  assert.deepEqual([...fs.files.keys()].filter((k) => k.endsWith('.tmp')), [])
})

test('enqueue with nothing playing plays the tracks', async () => {
  const { aimp, playback } = setup()
  await playback.enqueue({ trackIds: ['r1', 'r2'], mode: 'end' })
  assert.deepEqual(aimp.s.list, paths('r1', 'r2'))
  assert.equal(aimp.s.file, paths('r1')[0])
})

test('enqueue end appends a playlist of the tracks with /INSERT', async () => {
  const { aimp, playback } = setup()
  await playback.playAlbum({ albumId: 'a1' })
  aimp.calls.length = 0
  await playback.enqueue({ trackIds: ['r1', 'r2'], mode: 'end' })
  const insert = aimp.calls.at(-1)
  assert.equal(insert.cmd, 'insertFile')
  assert.match(basename(insert.args.path), /^B-Side-\d+-r\.m3u8$/)
  assert.equal(dirname(insert.args.path), DIR)
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 't3', 't5', 'r1', 'r2'))
  // B-Side's queue follows: "next" while the last appended track plays lands after it, and the
  // tracks before it stay in the list.
  Object.assign(aimp.s, { file: paths('r2')[0], at: 5 })
  await playback.enqueue({ trackIds: ['t1'], mode: 'next' })
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 't3', 't5', 'r1', 'r2', 't1'))
  assert.equal(aimp.s.at, 5)
})

test('enqueue next rebuilds the queue after the playing track and returns to its position', async () => {
  const { aimp, playback } = setup()
  await playback.playAlbum({ albumId: 'a1' })
  Object.assign(aimp.s, { file: paths('t2')[0], positionMs: 61000, at: 1 }) // playing 02 Baby Blue
  aimp.calls.length = 0
  await playback.enqueue({ trackIds: ['r1'], mode: 'next' })
  // Rebuilt with the tracks before the playing one, so Previous still reaches them.
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 'r1', 't3', 't5'))
  assert.equal(aimp.s.file, paths('t2')[0])
  const seek = aimp.calls.filter((c) => c.cmd === 'seek').at(-1)
  assert.ok(seek.args.positionMs >= 61000 && seek.args.positionMs < 63000, `seek ${seek.args.positionMs}`)
  assert.equal(aimp.s.state, 'playing')
})

test('enqueue next while paused stays paused', async () => {
  const { aimp, playback } = setup()
  await playback.playAlbum({ albumId: 'a1' })
  Object.assign(aimp.s, { state: 'paused', positionMs: 5000 })
  await playback.enqueue({ trackIds: ['r1'], mode: 'next' })
  assert.equal(aimp.s.state, 'paused')
  assert.equal(aimp.s.positionMs > 5000, true)
})

test('enqueue while AIMP plays a playlist of its own appends to it, even for next', async () => {
  const { aimp, playback } = setup({ playing: ELSEWHERE })
  await playback.enqueue({ trackIds: ['r1'], mode: 'next' })
  assert.deepEqual(aimp.cmds(), ['insertFile'])
  assert.deepEqual(aimp.s.list, [ELSEWHERE, ...paths('r1')])
})

test('a moment of "stopped" between files is not taken for nothing playing', async () => {
  const { fs, aimp } = setup({ playing: ELSEWHERE })
  let first = true
  const flaky = async (cmd, args) => {
    if (cmd === 'state' && first) {
      first = false
      return { running: true, state: 'stopped', positionMs: 0, track: { active: true, fileName: ELSEWHERE } }
    }
    return aimp.call(cmd, args)
  }
  const playback = createPlayback({ call: flaky, resolveTracks: async (ids) => ALL.filter((t) => ids.includes(t.id)), albumTracks: async () => [], dir: DIR, fs, sleep: async () => {}, random: () => 'r' })
  await playback.enqueue({ trackIds: ['r1'], mode: 'end' })
  assert.deepEqual(aimp.cmds(), ['insertFile'])
  assert.deepEqual(aimp.s.list, [ELSEWHERE, ...paths('r1')])
})

test('old playlist files are removed once AIMP has had time to read them', async () => {
  const { fs, playback } = setup({ playing: ELSEWHERE })
  fs.files.set(join(DIR, 'B-Side-1-old.m3u8'), { text: '#EXTM3U\n', mtimeMs: -10 * 60 * 1000 })
  fs.files.set(join(DIR, 'notes.txt'), { text: '', mtimeMs: -10 * 60 * 1000 })
  await playback.enqueue({ trackIds: ['r1'], mode: 'end' })
  assert.equal(fs.files.has(join(DIR, 'B-Side-1-old.m3u8')), false)
  assert.equal(fs.files.has(join(DIR, 'notes.txt')), true)
  assert.equal([...fs.files.keys()].filter((k) => basename(k).startsWith('B-Side-')).length, 1)
})

test('a long list goes to AIMP in two steps, in order: a few tracks at once, then the rest', async () => {
  const B = String.fromCharCode(92)
  const many = Array.from({ length: 60 }, (_, i) => ({ id: 'L' + i, path: ['C:', 'Lib', `L${i}.flac`].join(B), cloudOnly: false }))
  const { aimp, playback } = setup({ tracks: many })
  await playback.playTracks({ trackIds: many.map((t) => t.id) })
  assert.deepEqual(aimp.cmds(), ['openFile', 'insertFile', 'insertFile'])
  assert.deepEqual(aimp.s.list, many.map((t) => t.path))
  const short = many.slice(0, 41)
  const two = setup({ tracks: short })
  await two.playback.playTracks({ trackIds: short.map((t) => t.id) })
  assert.deepEqual(two.aimp.cmds(), ['openFile', 'insertFile'], 'up to 40 more tracks go in one step')
})

test('the rest of a long list is not added once the listener left it for another playlist', async () => {
  const B = String.fromCharCode(92)
  const many = Array.from({ length: 60 }, (_, i) => ({ id: 'L' + i, path: ['C:', 'Lib', `L${i}.flac`].join(B), cloudOnly: false }))
  const fs = fakeFs()
  const aimp = fakeAimp(fs)
  let inserts = 0
  const call = async (cmd, args) => {
    const out = await aimp.call(cmd, args)
    if (cmd === 'insertFile' && ++inserts === 1) aimp.s.file = ELSEWHERE // switched playlists meanwhile
    return out
  }
  const playback = createPlayback({ call, resolveTracks: async (ids) => many.filter((t) => ids.includes(t.id)), albumTracks: async () => [], dir: DIR, fs, sleep: async () => {}, random: () => 'r' })
  await playback.playTracks({ trackIds: many.map((t) => t.id) })
  assert.deepEqual(aimp.cmds(), ['openFile', 'insertFile'])
  assert.equal(aimp.s.list.length, 21, 'the first track and the first 20 only')
})

test('a long list stops going in, and nothing is reopened, when AIMP plays something else meanwhile', async () => {
  const B = String.fromCharCode(92)
  const many = Array.from({ length: 60 }, (_, i) => ({ id: 'L' + i, path: ['C:', 'Lib', `L${i}.flac`].join(B), cloudOnly: false }))
  const run = async ({ startIndex = 0, away, when = 'insert' }) => {
    const fs = fakeFs()
    const aimp = fakeAimp(fs)
    let inserts = 0
    if (when === 'write') {
      // The switch happens while the second list file is written.
      const writeFile = fs.writeFile
      let writes = 0
      fs.writeFile = async (...args) => {
        const out = await writeFile(...args)
        if (++writes === 2) aimp.s.file = away
        return out
      }
    }
    const call = async (cmd, args) => {
      const out = await aimp.call(cmd, args)
      if (when === 'insert' && cmd === 'insertFile' && ++inserts === 1) aimp.s.file = away
      return out
    }
    const playback = createPlayback({ call, resolveTracks: async (ids) => many.filter((t) => ids.includes(t.id)), albumTracks: async () => [], dir: DIR, fs, sleep: async () => {}, random: () => 'r' })
    await playback.playTracks({ trackIds: many.map((t) => t.id), startIndex })
    return aimp
  }
  // Another playlist that holds a later track of this list: still not ours.
  let aimp = await run({ away: many[50].path })
  assert.deepEqual(aimp.cmds().filter((c) => c === 'openFile' || c === 'insertFile'), ['openFile', 'insertFile'])
  aimp = await run({ away: ELSEWHERE, when: 'write' })
  assert.deepEqual(aimp.cmds().filter((c) => c === 'openFile' || c === 'insertFile'), ['openFile', 'insertFile'], 'checked right before it goes')
  aimp = await run({ away: ELSEWHERE, startIndex: 30 })
  assert.deepEqual(aimp.cmds().filter((c) => c === 'openFile' || c === 'insertFile'), ['openFile', 'insertFile'], 'no step and no reopen of track 30')
})

test('disconnecting one cloud keeps a queue of another cloud', async () => {
  const fs = fakeFs()
  const B = String.fromCharCode(92)
  const od = { id: 'c1', path: B + B + ['b-side-onedrive', 'F', 'a.flac'].join(B), cloud: true, title: 'A', artist: 'X', album: 'Y', durationMs: 1000, number: 1, disc: 1, albumId: 'al' }
  let known = [od]
  fs.readFile = async (p) => {
    if (!fs.files.has(p)) throw Object.assign(new Error('missing'), { code: 'ENOENT' })
    return fs.files.get(p).text
  }
  // A OneDrive queue as a previous worker left it.
  await fs.writeFile(join(DIR, 'cloud-queue.json'), JSON.stringify({ list: [{ id: 'c1' }], added: [{ i: 0, at: 0 }], last: -1 }))
  const again = createPlayback({ call: async (cmd) => (cmd === 'state' ? { running: true, state: 'stopped', track: { active: false } } : true), resolveTracks: async (ids) => known.filter((t) => ids.includes(t.id)), albumTracks: async () => [], dir: DIR, fs, sleep: async () => {}, random: () => 'r' })
  await again.restored
  await again.forgetCloud((p) => p.toLowerCase().startsWith(B + B + 'b-side-dropbox' + B))
  assert.equal(fs.files.has(join(DIR, 'cloud-queue.json')), true, "Dropbox's disconnect leaves OneDrive's queue")
  known = [] // OneDrive cleared: its tracks are unknown now
  await again.forgetCloud((p) => p.toLowerCase().startsWith(B + B + 'b-side-onedrive' + B))
  assert.equal(fs.files.has(join(DIR, 'cloud-queue.json')), false)
})

test('requests run one at a time', async () => {
  const { aimp, playback } = setup({ lag: 3 })
  await Promise.all([playback.playTracks({ trackIds: ['t1', 't2'] }), playback.playTracks({ trackIds: ['r1', 'r2'] })])
  assert.deepEqual(aimp.cmds(), ['openFile', 'insertFile', 'openFile', 'insertFile'])
  assert.deepEqual(aimp.s.list, paths('r1', 'r2'))
})

const emptyLibrary = () => ({ handlers: {}, idsForPath: () => ({ trackId: null, albumId: null }), trackPaths: () => [], albumTrackIds: () => null, ensureLoaded: async () => {} })

test('the worker registers the playback handlers; tracks the library does not know are refused', async () => {
  const handlers = createHandlers({ aimp: { request: async () => ({ running: false }) }, online: { get: () => ({ online: true }) }, library: emptyLibrary() })
  for (const name of ['player.playAlbum', 'player.playTracks', 'player.enqueue']) assert.equal(typeof handlers[name], 'function', name)
  await assert.rejects(handlers['player.playAlbum']({ albumId: 'a1' }), (e) => e.code === 'invalid')
  await assert.rejects(handlers['player.enqueue']({ trackIds: ['t1'], mode: 'end' }), (e) => e.code === 'invalid')
  await assert.rejects(handlers['player.playTracks']({}), (e) => e.code === 'invalid')
})

test('the worker hands the paths of the library to the helper', async () => {
  const fs = fakeFs()
  const aimp = fakeAimp(fs)
  const handlers = createHandlers({
    aimp: { request: (cmd, args) => aimp.call(cmd, args) },
    online: { get: () => ({ online: true }) },
    // As W7's library answers: ids in order, unknown ids left out; an album's ids in play order.
    library: {
      ...emptyLibrary(),
      trackPaths: (ids) => ids.filter((id) => ALL.some((t) => t.id === id)).map((id) => ({ id, path: ALL.find((t) => t.id === id).path, cloudOnly: false })),
      albumTrackIds: (albumId) => (albumId === 'a1' ? ['t1', 't2', 't3', 't5'] : null)
    },
    playback: { dir: DIR, fs, sleep: async () => {} }
  })
  assert.deepEqual(await handlers['player.playTracks']({ trackIds: ['t1', 'gone', 'r2'] }), { ok: true })
  assert.deepEqual(aimp.calls.find((c) => c.cmd === 'openFile').args, { path: paths('t1')[0] })
  assert.deepEqual(aimp.s.list, paths('t1', 'r2'))
  await handlers['player.playAlbum']({ albumId: 'a1', trackId: 't3' })
  assert.deepEqual(aimp.s.list, paths('t1', 't2', 't3', 't5'))
  assert.equal(aimp.s.file, paths('t3')[0])
  await assert.rejects(handlers['player.playAlbum']({ albumId: 'nope' }), (e) => e.code === 'invalid')
})

test('player.playCollection plays what library.collection picks, from its first track', async () => {
  const fs = fakeFs()
  const aimp = fakeAimp(fs)
  const asked = []
  const handlers = createHandlers({
    aimp: { request: (cmd, args) => aimp.call(cmd, args) },
    online: { get: () => ({ online: true }) },
    library: {
      ...emptyLibrary(),
      handlers: { 'library.collection': async (input) => (asked.push(input), { trackIds: ['r2', 't1'], total: 9, folder: input.folder ?? null }) },
      trackPaths: (ids) => ids.filter((id) => ALL.some((t) => t.id === id)).map((id) => ({ id, path: ALL.find((t) => t.id === id).path, cloudOnly: false }))
    },
    playback: { dir: DIR, fs, sleep: async () => {} }
  })
  assert.deepEqual(await handlers['player.playCollection']({ folder: 'Jazz' }), { playing: 2, total: 9, folder: 'Jazz', shuffled: true })
  assert.deepEqual(asked, [{ folder: 'Jazz', root: undefined, shuffle: undefined }])
  assert.deepEqual(aimp.s.list, paths('r2', 't1'))
  assert.equal((await handlers['player.playCollection']({ shuffle: false })).shuffled, false)
})

test('starting inside a list turns shuffle off while it steps and puts mute and shuffle back', async () => {
  const { aimp, playback } = setup({ extra: { shuffle: true } })
  await playback.playAlbum({ albumId: 'a1', trackId: 't5' })
  assert.equal(aimp.s.file, paths('t5')[0])
  assert.deepEqual(aimp.cmds(), ['mute', 'shuffle', 'openFile', 'insertFile', 'next', 'next', 'next', 'seek', 'shuffle', 'mute'])
  assert.equal(aimp.s.shuffle, true)
  assert.equal(aimp.s.mute, false)
  const muted = setup({ extra: { mute: true } })
  await muted.playback.playAlbum({ albumId: 'a1', trackId: 't2' })
  assert.equal(muted.aimp.cmds().includes('mute'), false) // already muted: left muted
})

test('when stepping leaves B-Side\'s list, the chosen track is opened on its own with the rest after it', async () => {
  const { aimp, playback } = setup({ extra: { leaves: true } })
  await playback.playAlbum({ albumId: 'a1', trackId: 't3' })
  assert.equal(aimp.s.file, paths('t3')[0])
  assert.deepEqual(aimp.s.list, paths('t3', 't5'))
  assert.equal(aimp.s.mute, false)
})
