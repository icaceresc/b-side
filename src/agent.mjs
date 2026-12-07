// B-Side's DJ for agents: a small MCP server (Model Context Protocol, Streamable HTTP with JSON
// answers) that Orca offers to the agents it launches (`contributes.mcpServers`), so an agent can
// say what is playing, play, pause, skip, set the volume, search the library, play an artist, an
// album, a track or a list of tracks, and queue them. It calls the same handlers the panel uses
// (src/player.mjs, src/library/index.mjs): read only on the music, nothing about accounts (no
// OneDrive sign-in, no settings), and paths never leave the worker.
//
// It listens on 127.0.0.1 only, at the port the manifest names, and answers only requests whose
// Host is that address (no DNS rebinding) and that carry no Origin (a web page always sends one).
// The setting `agentAccess` turns it off. Orca 1.4.280 keeps MCP servers behind a switch that is off
// until the feature ships, so the same tools also answer plain POSTs at /dj/<tool>, which the agent
// skill teaches (src/agent-skill.mjs).
import { createServer } from 'node:http'

export const MCP_PORT = 47729
export const MCP_PATH = '/mcp'
export const DJ_PATH = '/dj/' // the same tools as plain POSTs, for the agent skill (src/agent-skill.mjs)
const PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05']
const MAX_BODY = 256 * 1024
const MAX_RESULTS = 25
const MAX_QUEUE = 500
const SETTLE_MS = 2500 // at most, for AIMP to show a control's effect
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function codedError(code, message) {
  const error = new Error(message)
  error.code = code
  return error
}

const secs = (ms) => (Number.isFinite(ms) ? Math.round(ms / 1000) : null)
const fold = (s) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

const ID = { type: 'string', minLength: 1, maxLength: 64 }
const IDS = { type: 'array', items: ID, minItems: 1, maxItems: MAX_QUEUE }

export const TOOLS = [
  {
    name: 'now_playing',
    title: 'What is playing',
    description: "What AIMP is playing through B-Side: title, artist, album, whether it plays or is paused, position, length, volume, shuffle and repeat, and whether the track is on this PC or in the cloud (OneDrive or Dropbox).",
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'control',
    title: 'Play, pause, skip',
    description: 'Controls playback in AIMP: play (resume), pause, toggle, next, previous or stop. Also turns shuffle or repeat on or off.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['play', 'pause', 'toggle', 'next', 'previous', 'stop', 'shuffle_on', 'shuffle_off', 'repeat_on', 'repeat_off'] }
      },
      required: ['action'],
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  },
  {
    name: 'set_volume',
    title: 'Volume',
    description: "Sets AIMP's volume: `level` from 0 to 100, or `change` up or down from the current volume (for example 10 or -10). Unmutes when it raises the volume.",
    inputSchema: {
      type: 'object',
      properties: { level: { type: 'number', minimum: 0, maximum: 100 }, change: { type: 'number', minimum: -100, maximum: 100 } },
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  {
    name: 'search_library',
    title: 'Search the music library',
    description: "Searches the person's music library (their folders, OneDrive and Dropbox) by name; accents and case do not matter. Returns artists, albums and tracks with the ids that play and enqueue take.",
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', minLength: 1, maxLength: 200 }, limit: { type: 'integer', minimum: 1, maximum: MAX_RESULTS } },
      required: ['query'],
      additionalProperties: false
    },
    annotations: { readOnlyHint: true, openWorldHint: false }
  },
  {
    name: 'play',
    title: 'Play music',
    description:
      'Plays from the library, replacing what AIMP plays. Give one of: `albumId` (optionally `trackId` to start at that track), `artistId` (all their albums, oldest first), `trackIds` (a list you build, played in that order: a playlist), or `query` (the best match by name; `kind` narrows it to an artist, an album or a track).',
    inputSchema: {
      type: 'object',
      properties: {
        albumId: ID,
        trackId: ID,
        artistId: ID,
        trackIds: IDS,
        query: { type: 'string', minLength: 1, maxLength: 200 },
        kind: { type: 'string', enum: ['artist', 'album', 'track'] }
      },
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  },
  {
    name: 'enqueue',
    title: 'Add to the queue',
    description: 'Adds tracks after the playing one (`mode` "next") or at the end of the queue ("end"): give `trackIds` or an `albumId`. When nothing plays, they play.',
    inputSchema: {
      type: 'object',
      properties: { trackIds: IDS, albumId: ID, mode: { type: 'string', enum: ['next', 'end'] } },
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  },
  {
    name: 'play_collection',
    title: 'Play the whole collection',
    description:
      'Plays the whole library, or one folder of it, shuffled (`shuffle` false keeps library order), replacing what AIMP plays. `folder` is a library folder\'s name, a connected OneDrive or Dropbox folder\'s name, or any folder inside one (an artist\'s, an album\'s), by name; leave it out for everything. A library over 5000 tracks plays a random 5000.',
    inputSchema: {
      type: 'object',
      properties: { folder: { type: 'string', minLength: 1, maxLength: 400 }, shuffle: { type: 'boolean' } },
      additionalProperties: false
    },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false }
  }
]

const INSTRUCTIONS =
  "B-Side plays the person's own music library in AIMP (Windows). Use now_playing to see what plays, search_library to find ids, then play or enqueue them. To make a playlist, search for tracks and pass their ids to play in order. play_collection plays everything, or one folder, shuffled. Nothing here changes or deletes music files."

/**
 * The tools, over `handlers` (the worker's panel handlers). Each tool returns { text, data }.
 */
export function createDj(handlers) {
  const ask = async (name, input = {}) => {
    const handler = handlers[name]
    if (!handler) throw codedError('unavailable', `${name} is not available`)
    return handler(input)
  }

  async function nowPlaying() {
    const s = await ask('player.state')
    if (!s?.running) return { text: 'AIMP is not running.', data: { running: false } }
    const t = s.track
    const data = {
      running: true,
      state: s.state,
      title: t?.title || null,
      artist: t?.artist || null,
      album: t?.album || null,
      year: t?.year || null,
      trackId: t?.trackId ?? null,
      albumId: t?.albumId ?? null,
      positionSec: secs(s.positionMs),
      durationSec: secs(s.durationMs),
      volume: s.volume,
      muted: Boolean(s.mute),
      shuffle: Boolean(s.shuffle),
      repeat: Boolean(s.repeat),
      source: t ? (t.cloud ? 'cloud' : 'pc') : null
    }
    if (!t) return { text: `AIMP is ${s.state}; no track.`, data }
    const clock = (n) => (n == null ? '?' : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`)
    return { text: `${s.state === 'playing' ? 'Playing' : s.state === 'paused' ? 'Paused' : 'Stopped'}: ${data.title ?? 'Untitled'}${data.artist ? ` by ${data.artist}` : ''}${data.album ? ` (${data.album})` : ''}, ${clock(data.positionSec)} of ${clock(data.durationSec)}, volume ${data.volume}${data.muted ? ' (muted)' : ''}.`, data }
  }

  async function control({ action } = {}) {
    const map = { play: ['play'], pause: ['pause'], toggle: ['playPause'], next: ['next'], previous: ['previous'], stop: ['stop'], shuffle_on: ['shuffle', { on: true }], shuffle_off: ['shuffle', { on: false }], repeat_on: ['repeat', { on: true }], repeat_off: ['repeat', { on: false }] }
    const m = map[action]
    if (!m) throw codedError('invalid', 'action must be one of ' + Object.keys(map).join(', '))
    const before = await ask('player.state').catch(() => null)
    await ask('player.command', { command: m[0], args: m[1] ?? {} })
    // AIMP takes a moment to switch tracks or states: answer with what it does once it did it.
    const done = (s) => {
      if (!s?.running) return true
      if (action === 'pause') return s.state !== 'playing'
      if (action === 'play') return s.state === 'playing'
      if (action === 'stop') return s.state === 'stopped'
      if (action === 'toggle') return s.state !== before?.state
      if (action === 'next' || action === 'previous') return (s.track?.key ?? null) !== (before?.track?.key ?? null) || s.positionMs < (before?.positionMs ?? 0) - 1000
      return true
    }
    for (let waited = 0; waited < SETTLE_MS && !done(await ask('player.state').catch(() => null)); waited += 150) await sleep(150)
    return nowPlaying()
  }

  async function setVolume({ level, change } = {}) {
    const s = await ask('player.state')
    if (!s?.running) throw codedError('aimp_closed', 'AIMP is not running')
    const base = Number(s.volume) || 0
    let to = Number.isFinite(level) ? level : Number.isFinite(change) ? base + change : NaN
    if (!Number.isFinite(to)) throw codedError('invalid', 'give level (0 to 100) or change (-100 to 100)')
    to = Math.max(0, Math.min(100, Math.round(to)))
    if (s.mute && to > 0) await ask('player.command', { command: 'mute', args: { on: false } })
    await ask('player.command', { command: 'volume', args: { volume: to } })
    return { text: `Volume ${to}.`, data: { volume: to } }
  }

  const artistOut = (a) => ({ id: a.id, name: a.name, albums: a.albumCount ?? a.albums ?? undefined })
  const albumOut = (a) => ({ id: a.id, title: a.title, artist: a.artist, year: a.year ?? null, tracks: a.trackCount ?? a.tracks ?? undefined })
  const trackOut = (t) => ({ id: t.id, title: t.title, artist: t.artist, album: t.album ?? null, albumId: t.albumId ?? null, durationSec: secs(t.durationMs) })

  async function search({ query, limit } = {}) {
    if (typeof query !== 'string' || !query.trim()) throw codedError('invalid', 'query is required')
    const n = Math.max(1, Math.min(MAX_RESULTS, Number.isInteger(limit) ? limit : 10))
    const r = await ask('library.search', { q: query, limit: n })
    const data = { artists: (r.artists ?? []).filter(Boolean).map(artistOut), albums: (r.albums ?? []).filter(Boolean).map(albumOut), tracks: (r.tracks ?? []).filter(Boolean).map(trackOut) }
    const total = data.artists.length + data.albums.length + data.tracks.length
    return { text: total ? `${data.artists.length} artists, ${data.albums.length} albums, ${data.tracks.length} tracks for "${query}".` : `Nothing in the library matches "${query}".`, data }
  }

  async function artistTrackIds(artistId) {
    const { albums } = await ask('library.artist', { id: artistId })
    const ordered = [...(albums ?? [])].sort((a, b) => (a.year ?? 9999) - (b.year ?? 9999))
    const ids = []
    for (const a of ordered) {
      const { tracks } = await ask('library.album', { id: a.id })
      for (const t of tracks ?? []) if (t && ids.length < 5000) ids.push(t.id)
    }
    return ids
  }

  // The best match for a name: an exact name first (album, artist, track, or only `kind`), else the
  // first result of that order.
  async function bestMatch(query, kind) {
    const r = await ask('library.search', { q: query, limit: 10 })
    const lists = { album: (r.albums ?? []).filter(Boolean), artist: (r.artists ?? []).filter(Boolean), track: (r.tracks ?? []).filter(Boolean) }
    const name = { album: (a) => a.title, artist: (a) => a.name, track: (t) => t.title }
    const order = kind ? [kind] : ['album', 'artist', 'track']
    const q = fold(query)
    for (const k of order) {
      const hit = lists[k].find((x) => fold(name[k](x)) === q)
      if (hit) return { kind: k, item: hit }
    }
    for (const k of order) if (lists[k].length) return { kind: k, item: lists[k][0] }
    return null
  }

  async function play(input = {}) {
    const given = ['albumId', 'artistId', 'trackIds', 'query'].filter((k) => input[k] !== undefined)
    if (given.length !== 1) throw codedError('invalid', 'give exactly one of albumId, artistId, trackIds or query')
    if (input.trackId !== undefined && input.albumId === undefined) throw codedError('invalid', 'trackId goes with albumId')
    let what
    if (input.albumId) {
      await ask('player.playAlbum', { albumId: input.albumId, ...(input.trackId ? { trackId: input.trackId } : {}) })
      const { album } = await ask('library.album', { id: input.albumId })
      what = `the album ${album.title} by ${album.artist}`
    } else if (input.artistId) {
      const ids = await artistTrackIds(input.artistId)
      if (!ids.length) throw codedError('not_found', 'That artist has no tracks in the library')
      await ask('player.playTracks', { trackIds: ids, startIndex: 0 })
      const { artist } = await ask('library.artist', { id: input.artistId })
      what = `${ids.length} tracks by ${artist.name}`
    } else if (input.trackIds) {
      await ask('player.playTracks', { trackIds: input.trackIds, startIndex: 0 })
      what = `${input.trackIds.length} track${input.trackIds.length === 1 ? '' : 's'}`
    } else {
      const m = await bestMatch(input.query, input.kind)
      if (!m) throw codedError('not_found', `Nothing in the library matches "${input.query}"`)
      if (m.kind === 'album') return play({ albumId: m.item.id })
      if (m.kind === 'artist') return play({ artistId: m.item.id })
      const { tracks } = await ask('library.album', { id: m.item.albumId })
      await ask('player.playAlbum', { albumId: m.item.albumId, trackId: m.item.id })
      what = `${m.item.title} by ${m.item.artist}, then the rest of ${m.item.album ?? 'its album'} (${(tracks ?? []).length} tracks)`
    }
    return { text: `Playing ${what}.`, data: { ok: true } }
  }

  async function enqueue({ trackIds, albumId, mode = 'end' } = {}) {
    if ((trackIds === undefined) === (albumId === undefined)) throw codedError('invalid', 'give trackIds or albumId')
    let ids = trackIds
    if (albumId) ids = ((await ask('library.album', { id: albumId })).tracks ?? []).map((t) => t.id)
    if (!ids?.length) throw codedError('not_found', 'No tracks to add')
    await ask('player.enqueue', { trackIds: ids.slice(0, MAX_QUEUE), mode })
    return { text: `Added ${ids.length} track${ids.length === 1 ? '' : 's'} ${mode === 'next' ? 'after the playing one' : 'to the end of the queue'}.`, data: { ok: true, added: ids.length } }
  }

  async function playCollection({ folder, shuffle } = {}) {
    if (folder !== undefined && (typeof folder !== 'string' || !folder.trim() || folder.length > 400)) throw codedError('invalid', 'folder is a folder name of 1 to 400 characters')
    if (shuffle !== undefined && typeof shuffle !== 'boolean') throw codedError('invalid', 'shuffle is true or false')
    const r = await ask('player.playCollection', { ...(folder !== undefined ? { folder } : {}), ...(shuffle !== undefined ? { shuffle } : {}) })
    const where = r.folder ? `the folder ${r.folder}` : 'the whole collection'
    const count = r.playing < r.total ? `${r.shuffled ? 'a random' : 'the first'} ${r.playing} of the ${r.total} tracks in ${where}` : `${r.playing} track${r.playing === 1 ? '' : 's'} from ${where}`
    return { text: `Playing ${count}${r.shuffled ? ', shuffled' : ''}.`, data: { ok: true, playing: r.playing, total: r.total, folder: r.folder, shuffled: r.shuffled } }
  }

  const run = { now_playing: nowPlaying, control, set_volume: setVolume, search_library: search, play, enqueue, play_collection: playCollection }
  return {
    tools: TOOLS,
    async call(name, args) {
      const fn = run[name]
      if (!fn) throw codedError('invalid', `Unknown tool ${name}`)
      return fn(args && typeof args === 'object' ? args : {})
    }
  }
}

/** One JSON-RPC message in, its answer out (null for a notification). */
export async function answer(dj, msg, { version = '0', log = () => {} } = {}) {
  const reply = (result) => ({ jsonrpc: '2.0', id: msg.id, result })
  const fail = (code, message) => ({ jsonrpc: '2.0', id: msg?.id ?? null, error: { code, message } })
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(-32600, 'Invalid request')
  const isNote = msg.id === undefined || msg.id === null
  switch (msg.method) {
    case 'initialize': {
      const asked = msg.params?.protocolVersion
      return reply({ protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0], capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'b-side', title: 'B-Side', version }, instructions: INSTRUCTIONS })
    }
    case 'ping':
      return reply({})
    case 'tools/list':
      return reply({ tools: dj.tools })
    case 'tools/call': {
      const name = msg.params?.name
      try {
        const out = await dj.call(name, msg.params?.arguments)
        return reply({ content: [{ type: 'text', text: out.text }], structuredContent: out.data })
      } catch (error) {
        if (error.code !== 'invalid' && error.code !== 'not_found' && error.code !== 'aimp_closed') log(`agent: ${name}: ${error.code ?? 'error'} ${error.message}`)
        return reply({ content: [{ type: 'text', text: `${error.code === 'aimp_closed' ? 'AIMP is not running.' : error.message}` }], isError: true })
      }
    }
    default:
      return isNote ? null : fail(-32601, `Method not found: ${msg.method}`)
  }
}

// A request body as text: UTF-8, or ISO-8859-1 when it is not valid UTF-8, which is what Windows
// PowerShell 5.1 sends for a string body whose -ContentType names no charset.
const utf8 = new TextDecoder('utf-8', { fatal: true })
export function bodyText(buf) {
  try {
    return utf8.decode(buf)
  } catch {
    return buf.toString('latin1')
  }
}

/**
 * The HTTP side: POST /mcp with one JSON-RPC message or a batch. `enabled()` says whether the
 * person allows agents (the `agentAccess` setting).
 */
export function createMcpServer({ dj, version = '0', port = MCP_PORT, enabled = async () => true, log = () => {} }) {
  const hosts = new Set([`127.0.0.1:${port}`, `localhost:${port}`])
  let lastListenError = null
  const send = (res, status, body, headers = {}) => {
    // The charset matters: without it Windows PowerShell 5.1 reads the UTF-8 answer as ISO-8859-1
    // ("ROSALÍA" became "ROSALÃA").
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
    res.end(body === undefined ? '' : JSON.stringify(body))
  }
  const server = createServer(async (req, res) => {
    try {
      if (!hosts.has(String(req.headers.host ?? '').toLowerCase()) || req.headers.origin !== undefined) return send(res, 403, { error: 'forbidden' })
      const path = new URL(req.url ?? '/', 'http://x').pathname
      const tool = path.startsWith(DJ_PATH) ? path.slice(DJ_PATH.length) : null
      if (path !== MCP_PATH && !(tool && TOOLS.some((t) => t.name === tool))) return send(res, 404, { error: 'not found' })
      if (req.method === 'DELETE' && !tool) return send(res, 204)
      if (req.method !== 'POST') return send(res, 405, { error: 'POST only' }, { Allow: 'POST' })
      if (!(await enabled())) return send(res, 403, { jsonrpc: '2.0', id: null, error: { code: -32001, message: "Agent access is off in B-Side's settings" } })
      if (!/application\/json/i.test(String(req.headers['content-type'] ?? ''))) return send(res, 415, { error: 'application/json only' })
      let size = 0
      const chunks = []
      for await (const c of req) {
        size += c.length
        if (size > MAX_BODY) return send(res, 413, { error: 'too large' })
        chunks.push(c)
      }
      let body
      try {
        body = JSON.parse(bodyText(Buffer.concat(chunks)) || (tool ? '{}' : ''))
      } catch {
        return send(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } })
      }
      // The plain route the agent skill uses: POST /dj/<tool> with the tool's arguments.
      if (tool) {
        try {
          const out = await dj.call(tool, body)
          return send(res, 200, out)
        } catch (error) {
          if (!['invalid', 'not_found', 'aimp_closed'].includes(error.code)) log(`agent: ${tool}: ${error.code ?? 'error'} ${error.message}`)
          return send(res, error.code === 'invalid' ? 400 : error.code === 'not_found' ? 404 : 409, { error: { code: error.code ?? 'error', message: error.code === 'aimp_closed' ? 'AIMP is not running' : error.message } })
        }
      }
      const many = Array.isArray(body)
      const out = (await Promise.all((many ? body.slice(0, 32) : [body]).map((m) => answer(dj, m, { version, log })))).filter(Boolean)
      if (!out.length) return send(res, 202)
      return send(res, 200, many ? out : out[0])
    } catch (error) {
      log(`agent: ${error.message}`)
      if (!res.headersSent) send(res, 500, { error: 'internal' })
    }
  })
  return {
    server,
    listening: () => server.listening,
    listen: () =>
      new Promise((resolve) => {
        // Both listeners go once either one fires, so retries never pile them up.
        const failed = (error) => {
          server.off('listening', ok)
          // Said once per cause, not at every retry (another program may hold the port).
          if (error.code !== lastListenError) log(`agent: cannot listen on 127.0.0.1:${port} (${error.code ?? error.message}); agents cannot reach B-Side`)
          lastListenError = error.code
          resolve(false)
        }
        const ok = () => {
          server.off('error', failed)
          server.unref() // never what keeps a process alive
          lastListenError = null
          resolve(true)
        }
        server.once('error', failed)
        server.once('listening', ok)
        server.listen(port, '127.0.0.1')
      }),
    close: () => new Promise((resolve) => (server.listening ? server.close(() => resolve()) : resolve()))
  }
}
