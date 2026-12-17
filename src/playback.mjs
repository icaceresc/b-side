// Plays library tracks in AIMP. AIMP's Remote API cannot load files (its "add" and "open"
// commands only show dialogs), so B-Side does what Explorer does, through AIMP's own file
// associations (BSideShell in native/aimp-helper.ps1). Measured on AIMP 4.60 (Store):
//   openFile (verb "open") on an audio file: AIMP handles it as a file opened from another app.
//     With AIMP's default "Add to empty playlist 'Default'" it empties "Default", adds the file
//     and plays it, about 0.3 s after the request.
//   insertFile (verb "AddToPlaylist", AIMP's /INSERT) on a .m3u8: AIMP appends its tracks, in
//     order, to the end of the playing playlist and keeps playing. UTF-8 without BOM.
// So a queue plays as: open its first track, wait until AIMP plays it, then append the rest.
// One playlist is reused. Opening the queue as a .m3u8 instead would add a new playlist tab on
// every play ("Open playlist files in new tabs", on by default), and AIMP cannot start a playlist
// at an entry or insert after the playing track, so "next" rebuilds the queue from the playing
// track and seeks back to where it was. To start at a track with the tracks before it in the
// list, the player is stopped and moved there with Next (see play()).
// Paths come from the library (resolveTracks/albumTracks), never from the panel.
// OneDrive tracks B-Side lists through Graph (`cloud: true`) are not files: AIMP plays them from
// the address `cloudEntry(path)` gives (a short-lived download URL that holds a credential, or My
// Clouds' cloud://). Opening a list of them would add an AIMP playlist tab on every play, so a cloud
// queue plays like a local one: B-Side opens its own silent file (STUB_NAME, a few seconds of WAV
// silence it writes once) to start a fresh "Default", appends the queue's links with /INSERT and
// steps from the silence to the chosen track with Next, AIMP muted meanwhile (measured 2026-11-28:
// 0.8 s to the 6th track). The tracks before the chosen one are in the list, so Previous reaches
// them. A link lasts about an hour and AIMP skips a failed link in under a second, so links go to
// AIMP in chunks of about CHUNK_MS of music: tick() (called with each state the panel asks for)
// appends the next chunk while the second to last one plays, and rebuilds the queue around the
// playing track when the links ahead are about to expire (after a long pause), paused if AIMP was.
import { randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, rename, stat, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { isVirtualPath } from './cloud/library.mjs'

export const MAX_TRACKS = 5000
const MAX_ID = 200
const LIST_PREFIX = 'B-Side-'
export const CLOUD_PREFIX = 'B-Side-Cloud-'
const CLOUD_START_MS = 45000 // first sound of a cloud track: 6 to 10 s measured, AIMP may be starting
const CLOUD_APPEND_KEEP_MS = 30000 // an appended cloud list, until AIMP surely read it
export const STUB_NAME = 'B-Side.wav'
export const CHUNK_MS = 40 * 60 * 1000 // music per chunk of links: each one starts well within its hour
const CHUNK_MAX = 40 // tracks per chunk (one Graph request each)
const BEFORE_MAX = 30 // tracks before the chosen one, for Previous
const UNKNOWN_TRACK_MS = 5 * 60 * 1000 // a track whose length is not known yet
export const LINK_REFRESH_MS = 45 * 60 * 1000 // links ahead older than this are replaced
const TICK_MS = 4000 // tick() looks at AIMP at most this often

/**
 * Silence as a WAV file (8 kHz, 8-bit mono, titled "B-Side"): what AIMP opens to start a fresh
 * playlist before a cloud queue is appended to it.
 */
export function silentWav(seconds = 8, rate = 8000) {
  const u32 = (v) => {
    const b = Buffer.alloc(4)
    b.writeUInt32LE(v)
    return b
  }
  const u16 = (v) => {
    const b = Buffer.alloc(2)
    b.writeUInt16LE(v)
    return b
  }
  const name = Buffer.from('B-Side\0\0', 'latin1')
  const info = Buffer.concat([Buffer.from('INFOINAM'), u32(name.length), name])
  const n = seconds * rate
  const body = Buffer.concat([
    Buffer.from('WAVE'),
    Buffer.from('fmt '), u32(16), u16(1), u16(1), u32(rate), u32(rate), u16(1), u16(8),
    Buffer.from('LIST'), u32(info.length), info,
    Buffer.from('data'), u32(n), Buffer.alloc(n, 0x80)
  ])
  return Buffer.concat([Buffer.from('RIFF'), u32(body.length), body])
}
const STALE_MS = 10 * 60 * 1000 // AIMP reads a playlist file after the request returns
const OPEN_TIMEOUT_MS = 20000 // opening also starts AIMP when it is closed
const START_TIMEOUT_MS = 15000 // until AIMP plays the opened file (AIMP starting, a cloud file)
const SETTLE_MS = 600 // AIMP reports "stopped" for a moment while it switches files
const STEP_MS = 120 // between verified Next steps while AIMP is muted
const APPEND_MS = 500 // AIMP adds tracks from /INSERT a moment after the request
const FIRST_APPEND = 20 // a long local list: these first, then the rest (appendLong)
export const HUNG_AFTER_MS = 8000 // AIMP silent this long is hung, not busy
const ANSWER_STEP_MS = 250

function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

export const hungError = () => codedError('aimp_hung', 'AIMP is not responding. Close it in Task Manager, then try again.')

export function queueDir(env = process.env) {
  return join(env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'B-Side', 'queue')
}

const isId = (v) => typeof v === 'string' && v.length > 0 && v.length <= MAX_ID
const isIndex = (v) => Number.isInteger(v) && v >= 0

/** Checks a playback request before anything is read or written; bad input throws `invalid`. */
export function playbackArgs(name, input) {
  const a = input && typeof input === 'object' ? input : {}
  const bad = (what) => codedError('invalid', `${name} needs ${what}`)
  const ids = () => {
    if (!Array.isArray(a.trackIds) || a.trackIds.length === 0 || a.trackIds.length > MAX_TRACKS || !a.trackIds.every(isId)) throw bad(`trackIds, 1 to ${MAX_TRACKS} track ids`)
    return [...a.trackIds]
  }
  switch (name) {
    case 'playAlbum':
      if (!isId(a.albumId)) throw bad('albumId, an album id')
      if (a.trackId !== undefined && a.trackId !== null && !isId(a.trackId)) throw bad('trackId, a track id of that album')
      return { albumId: a.albumId, trackId: a.trackId ?? null }
    case 'playTracks': {
      const trackIds = ids()
      const startIndex = a.startIndex ?? 0
      if (!isIndex(startIndex) || startIndex >= trackIds.length) throw bad('startIndex, an index into trackIds')
      return { trackIds, startIndex }
    }
    case 'enqueue': {
      const trackIds = ids()
      if (a.mode !== 'next' && a.mode !== 'end') throw bad("mode, 'next' or 'end'")
      return { trackIds, mode: a.mode }
    }
    default:
      throw codedError('invalid', `Unknown playback request ${name}`)
  }
}

// An absolute local or UNC path that cannot break a playlist line or the helper's quoting.
// A OneDrive track's virtual path (src/cloud) is not a file: it reads as a network share, so never.
const isSafePath = (p) => typeof p === 'string' && /^(?:[a-zA-Z]:\\|\\\\[^\\])/.test(p) && !/["\u0000-\u001f]/.test(p) && !isVirtualPath(p)

/** The playlist AIMP reads: extended M3U, UTF-8 without BOM, one absolute path per line. */
export function playlistText(paths) {
  return `#EXTM3U\n${paths.join('\n')}\n`
}

// One line of text for a playlist: no line breaks or control characters.
const oneLine = (v) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 300)

/**
 * A cloud list: each address after an #EXTINF line with the track's length and "Artist - Title",
 * which AIMP shows (and reports) for a web address it cannot read tags from before it plays.
 */
export function cloudPlaylistText(tracks) {
  const lines = ['#EXTM3U']
  for (const t of tracks) {
    if (t.cloud && (t.title || t.artist)) {
      const secs = t.durationMs > 0 ? Math.round(t.durationMs / 1000) : -1
      lines.push(`#EXTINF:${secs},${[oneLine(t.artist), oneLine(t.title)].filter(Boolean).join(' - ')}`)
    }
    lines.push(t.aimp)
  }
  return lines.join('\n') + '\n'
}

const byDiscAndNumber = (a, b) => (a.disc ?? 0) - (b.disc ?? 0) || (a.number ?? 0) - (b.number ?? 0)
const fold = (v) => String(v ?? '').normalize('NFC').toLowerCase().trim()
const samePath = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase()
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const defaultFs = { mkdir, readdir, readFile, rename, stat, unlink, writeFile }
// Which cloud tracks the last cloud list held (ids and numbers, never an address), so a worker Orca
// restarted still knows which one AIMP plays.
const CLOUD_QUEUE_FILE = 'cloud-queue.json'

// One playlist line: no line breaks or control characters, which would split or bend it.
const isSafeEntry = (e) => typeof e === 'string' && e.length > 0 && e.length < 4096 && !/[\u0000-\u001f\u007f]/.test(e)

/** Removes the cloud lists a previous worker left (they may hold short-lived download URLs). */
export async function cleanCloudLists(dir = queueDir(), fs = defaultFs) {
  const names = await fs.readdir(dir).catch(() => [])
  await Promise.all(names.filter((n) => n.startsWith(CLOUD_PREFIX)).map((n) => fs.unlink(join(dir, n)).catch(() => {})))
}

/**
 * call(cmd, args, options): the helper request (createHandlers' `call`).
 * resolveTracks(ids) -> [{ id, path, albumId, disc, number }] for the ids it knows.
 * albumTracks(albumId) -> the same shape for every track of the album, or [] when unknown.
 */
export function createPlayback({ call, resolveTracks, albumTracks, cloudEntry = null, dir = queueDir(), fs = defaultFs, now = () => Date.now(), sleep = delay, random = () => randomBytes(6).toString('hex'), later = (ms, fn) => setTimeout(fn, ms).unref?.() }) {
  // The tracks of the B-Side playlist AIMP last opened, in order, to place "next" after the playing one.
  let queue = []
  // The cloud queue AIMP plays: `list`, every track asked for, in order; `added`, what B-Side put in
  // AIMP's playlist after its silence ({ i: index in list, at: when its link was made, aimp: the
  // address, never stored }); `last`, the added entry AIMP played when last seen. null otherwise.
  let cq = null
  let busy = 0 // a play request is running: tick() waits
  let lastTick = -Infinity
  let ticking = false
  const slim = (t) => ({ id: t.id, number: t.number ?? null, disc: t.disc ?? null, album: t.album ?? null, durationMs: t.durationMs ?? null, cloud: Boolean(t.cloud) })
  const keepCloudQueue = () => {
    const data = cq ? { list: cq.list.map(slim), added: cq.added.map(({ i, at }) => ({ i, at })), last: cq.last } : null
    return fs.writeFile(join(dir, CLOUD_QUEUE_FILE), JSON.stringify(data), 'utf8').catch(() => {})
  }
  // A cloud queue a previous worker left: read once, only while nothing newer is known. Its tracks
  // are ids only; tick() asks the library for them again when it needs more links.
  const restored = (async () => {
    try {
      const data = JSON.parse(await fs.readFile(join(dir, CLOUD_QUEUE_FILE), 'utf8'))
      const list = Array.isArray(data?.list) ? data.list.filter((t) => t && isId(t.id)).slice(0, MAX_TRACKS) : []
      const added = Array.isArray(data?.added) ? data.added.filter((a) => a && isIndex(a.i) && a.i < list.length && Number.isFinite(a.at)) : []
      if (!cq && list.length && added.length) cq = { list, added, last: isIndex(data.last) && data.last < added.length ? data.last : -1, stale: true }
    } catch {
      /* none */
    }
  })()
  let chain = Promise.resolve()
  // One request at a time: the queue file and `queue` belong to the last one.
  const serial = (work) => {
    const run = chain.then(work, work)
    chain = run.catch(() => {})
    return run
  }

  async function tracksFor(ids) {
    const found = await resolveTracks(ids)
    const byId = new Map((found ?? []).filter((t) => t && (t.cloud ? cloudEntry : isSafePath(t.path))).map((t) => [t.id, t]))
    // Ids the library no longer knows (a rescan in between) are skipped.
    const tracks = ids.map((id) => byId.get(id)).filter(Boolean)
    if (tracks.length === 0) throw codedError('invalid', 'Those tracks are not in the library')
    return tracks
  }

  // AIMP's address of each track: the file, or the cloud entry. Tracks without one are left out.
  // `from` numbers them (`i`) by their place in the queue.
  async function entriesOf(tracks, from = 0) {
    const out = []
    for (const [k, t] of tracks.entries()) {
      let entry = t.path
      if (t.cloud) entry = await cloudEntry(t.path).then((e) => e.entry, () => null)
      if (isSafeEntry(entry)) out.push({ ...t, aimp: entry, i: from + k })
    }
    if (!out.length) throw codedError('offline', 'OneDrive did not give the tracks to play')
    return out
  }

  const drop = (file) => fs.unlink(file).catch(() => {})

  // AIMP's state once it answers, or null when it is closed (or nothing can tell). One that stays
  // silent for HUNG_AFTER_MS is hung.
  async function answering() {
    const since = now()
    for (;;) {
      try {
        const raw = await call('state')
        return raw?.running ? raw : null
      } catch (error) {
        if (error.code === 'aimp_hung') throw error
        if (error.code !== 'aimp_timeout') return null
        if (now() - since >= HUNG_AFTER_MS) throw hungError()
        await sleep(ANSWER_STEP_MS)
      }
    }
  }

  // The one way a file reaches AIMP, and only while it answers: each file handed over starts
  // another AIMP.exe, which would wait on a hung one. `guard`, when given, is the last read before
  // it goes, and false sends nothing.
  async function hand(cmd, path, guard = null) {
    await answering()
    if (guard && !(await guard())) return false
    await call(cmd, { path }, { timeout: OPEN_TIMEOUT_MS })
    return true
  }

  // The end (exclusive) of the chunk of `list` from `from`: about CHUNK_MS of music, 1 to CHUNK_MAX tracks.
  function chunkEnd(list, from) {
    let end = from
    let ms = 0
    while (end < list.length && end - from < CHUNK_MAX && (end === from || ms < CHUNK_MS)) {
      ms += list[end].durationMs > 0 ? list[end].durationMs : UNKNOWN_TRACK_MS
      end++
    }
    return end
  }

  // B-Side's silence, written once beside the queue lists.
  async function stubFile() {
    const file = join(dir, STUB_NAME)
    const bytes = silentWav()
    const s = await fs.stat(file).catch(() => null)
    if (s?.size !== bytes.length) {
      await fs.mkdir(dir, { recursive: true })
      const tmp = join(dir, `${STUB_NAME}.${random()}.tmp`)
      await fs.writeFile(tmp, bytes)
      await fs.rename(tmp, file).catch(async (error) => {
        await fs.unlink(tmp).catch(() => {})
        if (!(await fs.stat(file).catch(() => null))) throw codedError('aimp_error', `Cannot write the play queue (${error.code ?? error.message})`)
      })
    }
    return file
  }
  const isStub = (file) => typeof file === 'string' && /[\\/]B-Side\.wav$/i.test(file)

  // Appends `entries` (from entriesOf) to AIMP's playing list through a one-off list file, removed
  // once AIMP surely read it (it holds short-lived links).
  // `onQueue`, when given: AIMP is read once more right before /INSERT (after the list file is
  // written), and false sends nothing (AIMP left B-Side's queue).
  async function insertCloud(entries, { onQueue = null } = {}) {
    const file = await writeList(`${CLOUD_PREFIX}${now()}-${random()}.m3u8`, null, cloudPlaylistText(entries))
    let sent = true // when in doubt, AIMP may be reading it
    try {
      sent = await hand('insertFile', file, onQueue)
    } finally {
      if (sent) later(CLOUD_APPEND_KEEP_MS, () => drop(file))
      else await drop(file)
    }
    return sent ? file : null
  }

  // Which entry of cq.added AIMP plays (`track`: AIMP's track), or -1. By address when AIMP reports
  // one. A OneDrive link has none (AIMP 4.60): then by what AIMP does report (track and disc number,
  // album, length), never contradicting any of them and matching at least one; among equals, the
  // nearest at or after the last one seen.
  function addedIndex(track) {
    return candidates(track)[0]?.k ?? -1
  }

  // Every added entry `track` could be, as { k, off } (off: how far its length is), best first.
  function candidates(track) {
    if (!cq || !track) return []
    const file = track.fileName ?? ''
    if (file) {
      const k = cq.added.findIndex((a) => a.aimp && samePath(a.aimp, file))
      return k < 0 ? [] : [{ k, off: 0 }]
    }
    const n = Number(track.trackNumber) || null
    const disc = Number(track.disc) || null
    const album = fold(track.album)
    const ms = Number(track.durationMs) || null
    const hits = []
    for (const [k, a] of cq.added.entries()) {
      const t = cq.list[a.i]
      if (!t?.cloud) continue
      let agree = 0
      if (n && t.number) {
        if (t.number !== n) continue
        agree++
      }
      if (disc && t.disc && t.disc !== disc) continue
      if (album && t.album) {
        if (fold(t.album) !== album) continue
        agree++
      }
      if (ms && t.durationMs > 0) {
        if (Math.abs(t.durationMs - ms) > 2500) continue
        agree++
      }
      if (agree) hits.push({ k, off: ms && t.durationMs > 0 ? Math.abs(t.durationMs - ms) : Infinity })
    }
    // The closest known length first (AIMP's helper reports no disc number; an unknown length comes
    // last), then the nearest at or after the last entry seen.
    const from = Math.max(cq.last, 0)
    const rank = (h) => [h.off, h.k >= from ? h.k - from : Infinity, -h.k]
    return hits
      .sort((a, b) => {
        const [x, y] = [rank(a), rank(b)]
        return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
      })
  }

  // AIMP's track now, and the cloud queue's entry it plays (-1: not B-Side's queue). Read again right
  // before B-Side changes AIMP's playlist, so a person who switched AIMP to something else meanwhile
  // never gets B-Side's links in their own list.
  // A playCloud guard: AIMP still plays added entry `k`; it brings the position and pause to keep.
  const stillOn = (k) => async () => {
    const w = await whereAimp()
    return w.k === k ? { raw: w.raw, positionMs: w.raw.positionMs ?? 0, paused: w.raw.state === 'paused' } : null
  }

  // A link AIMP names no file for and has read nothing of yet (no number, album or length): with
  // nothing to compare, one of B-Side's own, just started. With tags that match none of B-Side's
  // links, it is someone else's.
  const untagged = (t) => !t.fileName && !Number(t.trackNumber) && !t.album && !Number(t.durationMs)

  const onOurQueue = async () => (await whereAimp()).k >= 0

  async function whereAimp() {
    const raw = await call('state').catch(() => null)
    const track = raw?.running && raw.track?.active && raw.state !== 'stopped' ? raw.track : null
    return { raw, track, k: track && !isStub(track.fileName) ? addedIndex(track) : -1 }
  }

  // Plays `tracks` (some from OneDrive) from `start`; see the header. Returns once AIMP is on the
  // chosen track (its sound may take a few more seconds).
  // `guard`, when given, is asked right before AIMP's playlist is replaced (after the links came):
  // false leaves AIMP alone (a rebuild while the person switched to something else).
  async function playCloud(tracks, { start = 0, resumeMs = 0, paused = false, guard = null } = {}) {
    const lo = Math.max(0, start - BEFORE_MAX)
    const hi = chunkEnd(tracks, start)
    const entries = await entriesOf(tracks.slice(lo, hi), lo)
    // The chosen track, or the first one after it that has a link.
    let k = entries.findIndex((e) => e.i >= start)
    if (k < 0) k = entries.length - 1
    const stub = await stubFile()
    // The last read of AIMP before its playlist is replaced: the guard's own (after the links came),
    // used as it is, with no other read in between. AIMP has no atomic "replace if unchanged", so
    // only the mute command stands between this read and the open.
    let raw
    if (guard) {
      const g = await guard()
      if (!g) return { ok: false, skipped: true }
      raw = g.raw
      resumeMs = g.positionMs ?? resumeMs
      paused = g.paused ?? paused
    } else raw = await call('state').catch(() => null)
    const restore = { mute: Boolean(raw?.mute), shuffle: Boolean(raw?.shuffle), running: Boolean(raw?.running) }
    const before = raw?.running ? { file: raw.track?.active ? (raw.track.fileName ?? '') : '', state: raw.state, positionMs: raw.positionMs ?? 0 } : null
    try {
      if (restore.running && !restore.mute) await call('mute', { on: true })
      await hand('openFile', stub)
      if (restore.shuffle) await call('shuffle', { on: false })
      await started(stub, before)
      // AIMP was closed: it started with the silence, and is muted only now.
      if (!restore.running) {
        const now0 = await call('state').catch(() => null)
        restore.mute = Boolean(now0?.mute)
        restore.shuffle = Boolean(now0?.shuffle)
        if (!restore.mute) await call('mute', { on: true })
        if (restore.shuffle) await call('shuffle', { on: false })
      }
      // Until the steps are done, AIMP must stay on B-Side's silence or its links: a person who
      // switches AIMP to something else meanwhile gets no /INSERT and no Next in their playlist.
      const changed = () => codedError('aimp_error', 'AIMP switched to something else while B-Side started the queue')
      const onSilence = async () => {
        const r = await call('state').catch(() => null)
        return Boolean(r?.running && r.track?.active && isStub(r.track.fileName))
      }
      const list = await insertCloud(entries, { onQueue: onSilence })
      if (!list) throw changed()
      queue = []
      cq = { list: tracks, added: entries.map((e) => ({ i: e.i, at: now(), aimp: e.aimp })), last: -1 }
      await keepCloudQueue()
      await sleep(APPEND_MS) // AIMP adds the tracks a moment after the request
      const onOurs = async () => {
        const r = await call('state').catch(() => null)
        const t = r?.running && r.track?.active ? r.track : null
        if (!t) return false
        // One of B-Side's, or one of its links whose tags AIMP has not read yet (see untagged).
        return isStub(t.fileName) || addedIndex(t) >= 0 || untagged(t)
      }
      // From the silence, the chosen entry is k + 1 steps away.
      for (let step = 0; step <= k; step++) {
        if (!(await onOurs())) {
          await drop(list)
          throw changed()
        }
        await call('next', {})
        await sleep(STEP_MS)
      }
      await settleOn(k)
      await drop(list) // AIMP plays from it: read
      // Seek and pause go only to B-Side's own track, checked once more.
      if ((resumeMs > 1000 || paused) && !(await onOurs())) throw changed()
      if (resumeMs > 1000) await call('seek', { positionMs: resumeMs }).catch(() => {})
      if (paused) {
        if (!(await onOurs())) throw changed()
        await call('pause', {}).catch(() => {})
      }
    } finally {
      if (restore.shuffle) await call('shuffle', { on: true }).catch(() => {})
      if (!restore.mute) await call('mute', { on: false }).catch(() => {})
    }
    return { ok: true }
  }

  // Until AIMP is on added entry `k`, correcting a step that did not land (a few verified steps).
  async function settleOn(k) {
    const since = now()
    let steps = 0
    while (now() - since < CLOUD_START_MS) {
      const raw = await call('state').catch(() => null)
      const track = raw?.running && raw.track?.active ? raw.track : null
      if (track && raw.state !== 'stopped' && !isStub(track.fileName)) {
        const maybe = candidates(track)
        // On it, or tied with the best match on the evidence, or a match whose length is unknown
        // (nothing to say it is not: the steps are trusted), or a link AIMP has not read yet.
        const at = maybe.some((m) => m.k === k && (m.off === maybe[0].off || m.off === Infinity)) ? k : (maybe[0]?.k ?? -1)
        if (at === k || (at < 0 && untagged(track))) {
          // On it, or a link AIMP has not read the tags of yet: trust the steps.
          if (at === k) cq.last = k
          return
        }
        if (at >= 0 && steps < 12) {
          steps++
          await call(at < k ? 'next' : 'previous', {})
        } else if (at < 0) throw codedError('aimp_error', 'AIMP switched to something else while B-Side started the queue')
      }
      await sleep(250)
    }
    throw codedError('aimp_timeout', 'AIMP did not start the track')
  }

  async function writeList(name, paths, text = playlistText(paths)) {
    await fs.mkdir(dir, { recursive: true })
    const file = join(dir, name)
    const tmp = join(dir, `${name}.${random()}.tmp`)
    await fs.writeFile(tmp, text, 'utf8')
    // Written aside and renamed: AIMP never reads half a playlist. AIMP may still be reading the
    // previous one for a moment, which Windows reports as busy.
    for (let attempt = 0; ; attempt++) {
      try {
        await fs.rename(tmp, file)
        return file
      } catch (error) {
        if (attempt >= 4 || !['EBUSY', 'EPERM', 'EACCES'].includes(error.code)) {
          await fs.unlink(tmp).catch(() => {})
          throw codedError('aimp_error', `Cannot write the play queue (${error.code ?? error.message})`)
        }
        await sleep(100)
      }
    }
  }

  async function clean() {
    const names = await fs.readdir(dir).catch(() => [])
    await Promise.all(
      names
        .filter((n) => n.startsWith(LIST_PREFIX))
        .map(async (n) => {
          const p = join(dir, n)
          const s = await fs.stat(p).catch(() => null)
          if (s && now() - s.mtimeMs > STALE_MS) await fs.unlink(p).catch(() => {})
        })
    )
  }

  async function state() {
    const raw = await call('state').catch(() => null)
    return raw?.running ? { file: raw.track?.active ? (raw.track.fileName ?? '') : '', state: raw.state, positionMs: raw.positionMs ?? 0 } : null
  }

  // What AIMP is playing or has paused, or null when it is closed or idle. AIMP reads "stopped"
  // for a moment between files, so a stop is checked twice.
  async function playing() {
    for (let attempt = 0; attempt < 2; attempt++) {
      const s = await state()
      if (s?.file && s.state !== 'stopped') return s
      if (!s) return null
      await sleep(SETTLE_MS)
    }
    return null
  }

  // Until AIMP plays `file` after it was asked to open it. When it was already playing that
  // file, AIMP restarts it: wait for the position to go back.
  async function started(file, before) {
    const since = now()
    const again = before && samePath(before.file, file)
    while (now() - since < START_TIMEOUT_MS) {
      const s = await state()
      if (s && samePath(s.file, file) && s.state !== 'stopped' && (!again || s.positionMs + 500 < before.positionMs || (before.positionMs < 1500 && now() - since >= SETTLE_MS))) return
      await sleep(50)
    }
    await answering() // a hung AIMP is told apart from a slow one
    throw codedError('aimp_timeout', 'AIMP did not start the track')
  }

  // A long local list goes to AIMP in two steps: AIMP reads every added file before it lists it
  // (seconds for hundreds of files it has not seen), and a Next pressed meanwhile finds the end of a
  // one-track playlist and stops (seen live: 641 tracks, Next 3 s later). The first few are in at once.
  // The rest goes only while AIMP still plays one of the tracks already in (`inAimp` plus the first
  // step), checked right before it goes: AIMP appends to the playlist that plays, and the listener
  // may have switched to another one meanwhile. Returns false when it stopped there.
  async function appendLong(tracks, inAimp) {
    if (tracks.length <= FIRST_APPEND * 2) {
      await append(tracks)
      return true
    }
    const first = tracks.slice(0, FIRST_APPEND)
    await append(first)
    await sleep(APPEND_MS) // in order: the first step before the rest
    const added = [...inAimp, ...first]
    const stillOurs = async () => {
      const s = await playing()
      return Boolean(s) && added.some((t) => samePath(t.path, s.file))
    }
    return (await append(tracks.slice(FIRST_APPEND), stillOurs)) !== null
  }

  // `guard`, when given, is asked once the list file is written, right before AIMP gets it: false
  // sends nothing and returns null.
  async function append(tracks, guard = null) {
    if (tracks.some((t) => t.cloud)) {
      const list = await entriesOf(tracks)
      await insertCloud(list)
      return list
    }
    const file = await writeList(`${LIST_PREFIX}${now()}-${random()}.m3u8`, tracks.map((t) => t.path))
    if (!(await hand('insertFile', file, guard))) return null
    await clean()
    return tracks
  }

  // Steps the playing AIMP to `tracks[start]` with Next/Previous, one verified step at a time.
  // While playing, Next and Previous move through the playing playlist (a stopped AIMP would move
  // through the playlist shown in its window instead). Returns whether it got there.
  async function stepTo(tracks, start) {
    const limit = start * 2 + 12
    for (let step = 0; step < limit; step++) {
      const s = await state()
      if (!s || s.state === 'stopped') {
        await sleep(STEP_MS)
        continue
      }
      const at = s.file ? tracks.findIndex((t) => samePath(t.path, s.file)) : -1
      if (at === start) return true
      if (at < 0) return false // AIMP left B-Side's playlist
      await call(at < start ? 'next' : 'previous', {})
      await sleep(STEP_MS)
    }
    return false
  }

  // Plays `tracks` as B-Side's queue starting at `start`, with every track in AIMP's playlist so
  // Previous reaches the ones before it (as Symfonium does). AIMP cannot open a playlist at an
  // entry, so B-Side opens the first track, appends the rest and steps to `start` with Next, then
  // goes back to its beginning. AIMP is muted meanwhile, so the tracks it passes are never heard,
  // and shuffle is off so Next is sequential; both are put back. When stepping fails, the chosen
  // track is opened on its own with the tracks after it, as before 2.0.1. resumeMs/paused bring
  // the start track back to where it was (used by "play next").
  async function play(tracks, { start = 0, resumeMs = 0, paused = false } = {}) {
    if (tracks.some((t) => t.cloud)) return playCloud(tracks, { start, resumeMs, paused })
    if (cq) {
      cq = null
      await keepCloudQueue()
    }
    const before = await state()
    const first = tracks[0].path
    let restore = null // AIMP's mute and shuffle, once B-Side has changed them
    const hush = async () => {
      const raw = await call('state').catch(() => null)
      restore = { mute: Boolean(raw?.mute), shuffle: Boolean(raw?.shuffle) }
      if (!restore.mute) await call('mute', { on: true })
      if (restore.shuffle) await call('shuffle', { on: false })
    }
    try {
      // A closed AIMP takes no control: it is muted once it is up.
      if (start > 0 && before) await hush()
      await hand('openFile', first)
      queue = [tracks[0]]
      // The rest is appended only once AIMP plays the first track: earlier, it would land in the
      // playlist that was playing before.
      const since = now()
      await started(first, before)
      if (start > 0 && !restore) await hush()
      // The listener went to another playlist while a long list went in: leave them there.
      if (tracks.length > 1 && !(await appendLong(tracks.slice(1), [tracks[0]]))) {
        queue = tracks.slice(0, 1 + FIRST_APPEND)
        return { ok: true }
      }
      queue = tracks
      let offset = now() - since
      if (start > 0) {
        await sleep(APPEND_MS) // AIMP adds the appended tracks a moment after the request
        if (await stepTo(tracks, start)) {
          await call('seek', { positionMs: 0 })
          offset = 0
        } else {
          const from = tracks[start].path
          const now0 = await state()
          await hand('openFile', from)
          await started(from, now0)
          if (start + 1 < tracks.length && !(await appendLong(tracks.slice(start + 1), [tracks[start]]))) {
            queue = tracks.slice(start, start + 1 + FIRST_APPEND)
            return { ok: true }
          }
          queue = tracks.slice(start)
          offset = 0
        }
      }
      if (resumeMs > 1000) await call('seek', { positionMs: resumeMs + offset })
      if (paused) await call('pause', {})
    } finally {
      if (restore?.shuffle) await call('shuffle', { on: true }).catch(() => {})
      if (restore && !restore.mute) await call('mute', { on: false }).catch(() => {})
    }
    return { ok: true }
  }

  // The full tracks of the cloud queue (a restored queue has ids only), or null when the library
  // no longer knows them.
  async function cloudTracks() {
    if (!cq.stale) return cq.list
    const found = new Map(((await resolveTracks(cq.list.map((t) => t.id))) ?? []).filter(Boolean).map((t) => [t.id, t]))
    if (!cq.list.every((t) => found.has(t.id))) return null
    cq.list = cq.list.map((t) => found.get(t.id))
    cq.stale = false
    return cq.list
  }

  // What tick() does, one request at a time with the others (see the header).
  async function refresh() {
    if (!cq) return
    const raw = await call('state').catch(() => null)
    const track = raw?.running && raw.track?.active ? raw.track : null
    if (!track || raw.state === 'stopped') return
    // Previous from the first track reached B-Side's silence: on to the first track again.
    if (isStub(track.fileName)) {
      if (raw.state === 'playing') await call('next', {})
      return
    }
    const k = addedIndex(track)
    if (k < 0) return // AIMP plays something else
    cq.last = k
    const t = now()
    // Links ahead that expire before AIMP reaches them (a long pause): the queue again from here.
    const ahead = cq.added.slice(k + 1).find((a) => cq.list[a.i]?.cloud)
    const mine = cq.added[k]
    if ((ahead && t - ahead.at > LINK_REFRESH_MS) || (raw.state === 'paused' && cq.list[mine.i]?.cloud && t - mine.at > LINK_REFRESH_MS)) {
      const tracks = await cloudTracks()
      if (!tracks) return
      await playCloud(tracks, { start: mine.i, guard: stillOn(k) })
      return
    }
    // The second to last entry plays: the next chunk of links.
    const next = Math.max(...cq.added.map((a) => a.i)) + 1
    if (k >= cq.added.length - 2 && next < cq.list.length) {
      const tracks = await cloudTracks()
      if (!tracks) return
      const entries = await entriesOf(tracks.slice(next, chunkEnd(tracks, next)), next)
      // AIMP left B-Side's queue while the links came: nothing is added.
      if (!(await insertCloud(entries, { onQueue: onOurQueue }))) return
      cq.added.push(...entries.map((e) => ({ i: e.i, at: now(), aimp: e.aimp })))
    }
    await keepCloudQueue()
  }

  // Runs `work` as a play request: tick() leaves AIMP alone meanwhile.
  const request = (work) =>
    serial(async () => {
      busy++
      try {
        return await work()
      } finally {
        busy--
      }
    })

  return {
    restored,
    /**
     * Forgets the cloud queue and deletes its files (Disconnect): ids, album names, any list left.
     * `belongs(path)`, when given, names the disconnected cloud's tracks: a queue of another cloud's
     * tracks only is kept (once that cloud is cleared, its tracks are unknown, so its queue goes).
     */
    forgetCloud: (belongs = null) =>
      // After any play or look under way (they could write the queue file again), never during one.
      serial(async () => {
        await restored
        if (belongs && cq) {
          const list = await cloudTracks().catch(() => null)
          if (list && !list.some((t) => belongs(t.path))) return
        }
        cq = null
        await fs.unlink(join(dir, CLOUD_QUEUE_FILE)).catch(() => {})
        await cleanCloudLists(dir, fs)
      }),
    /**
     * The B-Side cloud track AIMP plays when it reports no file name (a web address, AIMP 4.60):
     * the one of the cloud queue with AIMP's track number (and disc), or null when unsure.
     */
    cloudGuess(track) {
      const k = addedIndex(track)
      return k >= 0 ? (cq.list[cq.added[k].i]?.id ?? null) : null
    },

    /**
     * Keeps a cloud queue playing (more links, fresh links, past the silence). Called with every
     * state the panel asks for; does its work in the background, at most every TICK_MS.
     */
    tick() {
      if (!cq || busy || ticking || now() - lastTick < TICK_MS) return null
      lastTick = now()
      ticking = true
      return serial(refresh)
        .catch(() => {})
        .finally(() => {
          ticking = false
        })
    },

    playAlbum: async (input) => {
      const { albumId, trackId } = playbackArgs('playAlbum', input)
      return request(async () => {
        const tracks = ((await albumTracks(albumId)) ?? []).filter((t) => t && (t.cloud ? cloudEntry : isSafePath(t.path))).sort(byDiscAndNumber)
        if (tracks.length === 0) throw codedError('invalid', 'That album is not in the library')
        const start = trackId === null ? 0 : tracks.findIndex((t) => t.id === trackId)
        if (start < 0) throw codedError('invalid', 'That track is not on the album')
        return play(tracks, { start })
      })
    },

    playTracks: async (input) => {
      const { trackIds, startIndex } = playbackArgs('playTracks', input)
      return request(async () => {
        const tracks = await tracksFor(trackIds)
        // Ids the library no longer knows are skipped: start at the chosen track, or the first one
        // after it the library still has.
        const known = new Set(tracks.map((t) => t.id))
        const chosen = trackIds.slice(startIndex).find((id) => known.has(id))
        const start = chosen ? tracks.findIndex((t) => t.id === chosen) : 0
        return play(tracks, { start })
      })
    },

    enqueue: async (input) => {
      const { trackIds, mode } = playbackArgs('enqueue', input)
      return request(async () => {
        const tracks = await tracksFor(trackIds)
        // A busy AIMP is waited for and a hung one reported: below, an AIMP that does not answer
        // would read as one that plays nothing, and these tracks would replace its queue.
        await answering()
        // A cloud queue: "next" rebuilds it from the playing track, "end" adds to its list (the
        // links go to AIMP with their chunk).
        if (cq) {
          const raw = await call('state').catch(() => null)
          const k = raw?.running && raw.track?.active && raw.state !== 'stopped' ? addedIndex(raw.track) : -1
          const list = k >= 0 ? await cloudTracks() : null
          if (list) {
            const i = cq.added[k].i
            const left = () => codedError('aimp_error', 'AIMP no longer plays the B-Side queue')
            if (mode === 'next') {
              const r = await playCloud([...list.slice(0, i + 1), ...tracks, ...list.slice(i + 1)], { start: i, guard: stillOn(k) })
              if (r.skipped) throw left()
              return r
            }
            const all = [...list, ...tracks].slice(0, MAX_TRACKS)
            const next = Math.max(...cq.added.map((a) => a.i)) + 1
            // Everything was in AIMP already: the added tracks follow at once. The queue changes
            // only once that worked, so a refused request leaves nothing behind for tick().
            if (next === list.length) {
              const entries = await entriesOf(all.slice(next, chunkEnd(all, next)), next)
              if (!(await insertCloud(entries, { onQueue: onOurQueue }))) throw left()
              cq.added.push(...entries.map((e) => ({ i: e.i, at: now(), aimp: e.aimp })))
            }
            cq.list = all
            await keepCloudQueue()
            return { ok: true }
          }
        }
        const current = await playing()
        // Nothing playing: there is no queue to add to, so the tracks play.
        if (!current) return play(tracks)
        const at = queue.findIndex((t) => samePath(t.path, current.file))
        if (mode === 'next' && at >= 0) {
          // AIMP's /INSERT only appends, so "next" rebuilds B-Side's queue from the playing track
          // and returns to the same point of it.
          return play([...queue.slice(0, at + 1), ...tracks, ...queue.slice(at + 1)], { start: at, resumeMs: current.positionMs, paused: current.state === 'paused' })
        }
        // "end", or "next" while AIMP plays a playlist that is not B-Side's: appended to it.
        const added = await append(tracks)
        if (at >= 0) queue = [...queue, ...added]
        return { ok: true }
      })
    }
  }
}
