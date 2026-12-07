// B-Side's DJ for agents (src/agent.mjs): the MCP messages, the tools over the panel's handlers,
// and the HTTP guard (127.0.0.1 only, no web page, the setting).
import assert from 'node:assert/strict'
import { request } from 'node:http'
import { test } from 'node:test'
import { answer, createDj, createMcpServer, TOOLS } from '../src/agent.mjs'

function fakeHandlers() {
  const calls = []
  const state = { running: true, state: 'playing', positionMs: 61000, durationMs: 200000, volume: 40, mute: true, shuffle: false, repeat: false, track: { title: 'Golden Hour Static', artist: 'Halcyon Tapedeck', album: 'Chrome Coastline', year: '2024', trackId: 't1', albumId: 'l1', cloud: false } }
  const albums = { l1: { id: 'l1', title: 'Chrome Coastline', artist: 'Halcyon Tapedeck', year: 2024, tracks: 2 }, l2: { id: 'l2', title: 'Neon Coast Telemetry', artist: 'Halcyon Tapedeck', year: 2021, tracks: 1 } }
  const tracks = { l1: [{ id: 't1', title: 'Golden Hour Static', artist: 'Halcyon Tapedeck', albumId: 'l1', durationMs: 150000 }, { id: 't2', title: 'Neon on the Window', artist: 'Halcyon Tapedeck', albumId: 'l1', durationMs: 104000 }], l2: [{ id: 't3', title: 'Signal', artist: 'Halcyon Tapedeck', albumId: 'l2' }] }
  const record = (name) => (input) => {
    calls.push([name, input])
    return { ok: true }
  }
  return {
    calls,
    state,
    handlers: {
      'player.state': async () => structuredClone(state),
      'player.command': async (input) => {
        calls.push(['player.command', input])
        if (input.command === 'volume') state.volume = input.args.volume
        if (input.command === 'mute') state.mute = input.args.on
        return { ok: true }
      },
      'player.playAlbum': async (i) => record('player.playAlbum')(i),
      'player.playTracks': async (i) => record('player.playTracks')(i),
      'player.enqueue': async (i) => record('player.enqueue')(i),
      'player.playCollection': async (i) => {
        calls.push(['player.playCollection', i])
        if (i.folder === 'Nowhere') throw Object.assign(new Error('No folder of the library is called "Nowhere"'), { code: 'not_found' })
        return i.folder ? { playing: 2, total: 2, folder: i.folder, shuffled: i.shuffle !== false } : { playing: 5000, total: 7200, folder: null, shuffled: i.shuffle !== false }
      },
      'library.search': async ({ q }) => (/coast/i.test(q) ? { artists: [{ id: 'a1', name: 'Halcyon Tapedeck', albums: 2 }], albums: [albums.l2, albums.l1], tracks: [{ ...tracks.l1[0], album: 'Chrome Coastline' }] } : { artists: [], albums: [], tracks: [] }),
      'library.album': async ({ id }) => ({ album: albums[id], tracks: tracks[id] }),
      'library.artist': async ({ id }) => ({ artist: { id, name: 'Halcyon Tapedeck' }, albums: [albums.l1, albums.l2] })
    }
  }
}

const rpc = (method, params, id = 1) => ({ jsonrpc: '2.0', id, method, ...(params ? { params } : {}) })

test('initialize, tools/list and unknown methods follow MCP', async () => {
  const dj = createDj(fakeHandlers().handlers)
  const init = await answer(dj, rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 't', version: '1' } }), { version: '2.5.0' })
  assert.equal(init.result.protocolVersion, '2025-03-26')
  assert.deepEqual(init.result.capabilities, { tools: { listChanged: false } })
  assert.equal(init.result.serverInfo.name, 'b-side')
  assert.equal((await answer(dj, rpc('initialize', { protocolVersion: '1999-01-01' }))).result.protocolVersion, '2025-06-18')
  const list = await answer(dj, rpc('tools/list'))
  assert.deepEqual(list.result.tools.map((t) => t.name), ['now_playing', 'control', 'set_volume', 'search_library', 'play', 'enqueue', 'play_collection'])
  for (const t of TOOLS) assert.equal(t.inputSchema.type, 'object')
  assert.equal(await answer(dj, { jsonrpc: '2.0', method: 'notifications/initialized' }), null, 'a notification gets no answer')
  assert.equal((await answer(dj, rpc('resources/list'))).error.code, -32601)
})

test('the tools: what plays, controls, volume, search, play and queue', async () => {
  const f = fakeHandlers()
  const dj = createDj(f.handlers)
  const now = await dj.call('now_playing', {})
  assert.match(now.text, /^Playing: Golden Hour Static by Halcyon Tapedeck \(Chrome Coastline\), 1:01 of 3:20, volume 40 \(muted\)\.$/)
  assert.equal(now.data.source, 'pc')
  f.state.track.cloud = true
  assert.equal((await dj.call('now_playing', {})).data.source, 'cloud', 'a OneDrive or Dropbox track is not "onedrive"')
  f.state.track.cloud = false
  await dj.call('control', { action: 'next' })
  assert.deepEqual(f.calls.at(-1), ['player.command', { command: 'next', args: {} }])
  await dj.call('control', { action: 'shuffle_on' })
  assert.deepEqual(f.calls.at(-1), ['player.command', { command: 'shuffle', args: { on: true } }])
  await assert.rejects(dj.call('control', { action: 'explode' }), { code: 'invalid' })
  const v = await dj.call('set_volume', { change: 15 })
  assert.equal(v.data.volume, 55)
  assert.equal(f.state.mute, false, 'raising the volume unmutes')
  assert.equal((await dj.call('set_volume', { level: 140 })).data.volume, 100)
  const s = await dj.call('search_library', { query: 'coast' })
  assert.deepEqual(s.data.albums.map((a) => a.id), ['l2', 'l1'])
  assert.equal(s.data.tracks[0].durationSec, 150)
  assert.match((await dj.call('search_library', { query: 'zzz' })).text, /Nothing/)
  // By name: an exact album title wins over the first result.
  await dj.call('play', { query: 'chrome coastline' })
  assert.deepEqual(f.calls.at(-1), ['player.playAlbum', { albumId: 'l1' }])
  await dj.call('play', { query: 'coast', kind: 'track' })
  assert.deepEqual(f.calls.at(-1), ['player.playAlbum', { albumId: 'l1', trackId: 't1' }])
  // An artist: every album, oldest first.
  await dj.call('play', { artistId: 'a1' })
  assert.deepEqual(f.calls.at(-1), ['player.playTracks', { trackIds: ['t3', 't1', 't2'], startIndex: 0 }])
  // A playlist the agent built.
  await dj.call('play', { trackIds: ['t2', 't3'] })
  assert.deepEqual(f.calls.at(-1), ['player.playTracks', { trackIds: ['t2', 't3'], startIndex: 0 }])
  await assert.rejects(dj.call('play', { albumId: 'l1', query: 'x' }), { code: 'invalid' })
  await assert.rejects(dj.call('play', { query: 'zzz' }), { code: 'not_found' })
  await dj.call('enqueue', { albumId: 'l2', mode: 'next' })
  assert.deepEqual(f.calls.at(-1), ['player.enqueue', { trackIds: ['t3'], mode: 'next' }])
  const err = await answer(dj, rpc('tools/call', { name: 'play', arguments: {} }))
  assert.equal(err.result.isError, true, 'a tool error is a result the agent reads, not a protocol error')
})

function post(port, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const data = typeof body === 'string' ? body : JSON.stringify(body)
    const req = request({ host: '127.0.0.1', port, path: '/mcp', method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', ...headers } }, (res) => {
      const chunks = []
      res.on('data', (c) => chunks.push(c))
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        resolve({ status: res.statusCode, body: text ? JSON.parse(text) : null })
      })
    })
    req.on('error', reject)
    req.end(data)
  })
}

test('the HTTP server: 127.0.0.1 only, no web pages, other hosts or a turned-off setting', async () => {
  let on = true
  const srv = createMcpServer({ dj: createDj(fakeHandlers().handlers), port: 0, enabled: async () => on })
  await new Promise((r) => srv.server.listen(0, '127.0.0.1', r))
  const port = srv.server.address().port
  // The server checks the Host against its own port, so it is made again on the port it got.
  await srv.close()
  const real = createMcpServer({ dj: createDj(fakeHandlers().handlers), port, enabled: async () => on })
  assert.equal(await real.listen(), true)
  try {
    const ok = await post(port, rpc('tools/call', { name: 'now_playing', arguments: {} }))
    assert.equal(ok.status, 200)
    assert.match(ok.body.result.content[0].text, /Golden Hour Static/)
    const batch = await post(port, [rpc('ping', null, 1), { jsonrpc: '2.0', method: 'notifications/initialized' }])
    assert.deepEqual(batch.body, [{ jsonrpc: '2.0', id: 1, result: {} }])
    assert.equal((await post(port, { jsonrpc: '2.0', method: 'notifications/initialized' })).status, 202)
    assert.equal((await post(port, rpc('ping'), { Origin: 'https://evil.example' })).status, 403, 'a web page is refused')
    assert.equal((await post(port, rpc('ping'), { Host: `evil.example:${port}` })).status, 403, 'another host name (DNS rebinding) is refused')
    assert.equal((await post(port, '{nope')).status, 400)
    assert.equal((await post(port, rpc('ping'), { 'Content-Type': 'text/plain' })).status, 415)
    on = false
    const off = await post(port, rpc('ping'))
    assert.equal(off.status, 403)
    assert.match(off.body.error.message, /off/)
  } finally {
    await real.close()
  }
  assert.equal(real.listening(), false)
  assert.equal(await real.listen(), true, 'turned on again, it listens again')
  await real.close()
})

test('the plain /dj/<tool> route the skill teaches, with the same guard', async () => {
  const probe = createMcpServer({ dj: createDj(fakeHandlers().handlers), port: 0 })
  await new Promise((r) => probe.server.listen(0, '127.0.0.1', r))
  const port = probe.server.address().port
  await probe.close()
  const srv = createMcpServer({ dj: createDj(fakeHandlers().handlers), port })
  await srv.listen()
  const at = (path, body, headers = {}) =>
    new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port, path, method: 'POST', headers: { 'Content-Type': 'application/json', ...headers } }, (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null') }))
      })
      req.on('error', reject)
      req.end(body)
    })
  try {
    const now = await at('/dj/now_playing', '')
    assert.equal(now.status, 200)
    assert.match(now.body.text, /Golden Hour Static/)
    assert.equal((await at('/dj/play', JSON.stringify({}))).status, 400)
    assert.equal((await at('/dj/play', JSON.stringify({ query: 'zzz' }))).status, 404)
    assert.equal((await at('/dj/format_disk', '{}')).status, 404, 'only the tools')
    assert.equal((await at('/dj/now_playing', '{}', { Origin: 'http://localhost:3000' })).status, 403)
  } finally {
    await srv.close()
  }
})

test('accents, Japanese and Chinese survive the HTTP answer and the request (PowerShell 5.1, curl, Node)', async () => {
  const names = ['ROSALÍA', '美波', '周杰倫', 'Björk']
  const handlers = fakeHandlers().handlers
  const seen = []
  handlers['library.search'] = async ({ q }) => {
    seen.push(q)
    return { artists: names.map((name, i) => ({ id: `a${i}`, name, albums: 1 })), albums: [{ id: 'l9', title: 'カワキヲアメク', artist: '美波', year: 2019, tracks: 1 }], tracks: [{ id: 't9', title: '晴天', artist: '周杰倫', albumId: 'l9', durationMs: 1000 }] }
  }
  const probe = createMcpServer({ dj: createDj(handlers), port: 0 })
  await new Promise((r) => probe.server.listen(0, '127.0.0.1', r))
  const port = probe.server.address().port
  await probe.close()
  const srv = createMcpServer({ dj: createDj(handlers), port })
  await srv.listen()
  const at = (body, contentType = 'application/json') =>
    new Promise((resolve, reject) => {
      const req = request({ host: '127.0.0.1', port, path: '/dj/search_library', method: 'POST', headers: { 'Content-Type': contentType } }, (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => resolve({ type: res.headers['content-type'], body: JSON.parse(Buffer.concat(chunks).toString('utf8')) }))
      })
      req.on('error', reject)
      req.end(body)
    })
  try {
    const out = await at(Buffer.from(JSON.stringify({ query: 'rosalía 美波 周杰倫' }), 'utf8'), 'application/json; charset=utf-8')
    // PowerShell 5.1 decodes an answer without a charset as ISO-8859-1: the header must name UTF-8.
    assert.match(out.type, /^application\/json; charset=utf-8$/i)
    assert.deepEqual(out.body.data.artists.map((a) => a.name), names)
    assert.equal(out.body.data.albums[0].title, 'カワキヲアメク')
    assert.equal(out.body.data.tracks[0].title, '晴天')
    assert.equal(seen.at(-1), 'rosalía 美波 周杰倫')
    // PowerShell 5.1 with -ContentType 'application/json' sends the body as ISO-8859-1.
    await at(Buffer.from(JSON.stringify({ query: 'rosalía' }), 'latin1'))
    assert.equal(seen.at(-1), 'rosalía')
  } finally {
    await srv.close()
  }
})

test('the agent skill is written only where the agent lives, kept up to date, and removed only if ours', async () => {
  const { mkdtemp, mkdir, readFile, writeFile, readdir } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const { syncSkill, MARKER } = await import('../src/agent-skill.mjs')
  const home = await mkdtemp(join(tmpdir(), 'bside-skill-'))
  await mkdir(join(home, '.claude'))
  const wrote = await syncSkill(true, { home, port: 4711 })
  assert.deepEqual(wrote, [join(home, '.claude', 'skills', 'b-side', 'SKILL.md')], 'no ~/.agents here: nothing written there')
  const text = await readFile(wrote[0], 'utf8')
  assert.match(text, /^---\nname: b-side\n/)
  assert.ok(text.includes(MARKER))
  assert.match(text, /http:\/\/127\.0\.0\.1:4711\/dj\/play/)
  assert.deepEqual(await syncSkill(true, { home, port: 4711 }), [], 'unchanged: not rewritten')
  // Someone else's skill of that name stays as it is.
  await mkdir(join(home, '.agents', 'skills', 'b-side'), { recursive: true })
  await writeFile(join(home, '.agents', 'skills', 'b-side', 'SKILL.md'), 'mine')
  assert.deepEqual(await syncSkill(true, { home, port: 4711 }), [])
  // An edited copy keeps the marker but is the person's now: not replaced, not removed.
  const mine = join(home, '.claude', 'skills', 'b-side', 'SKILL.md')
  await writeFile(mine, (await readFile(mine, 'utf8')) + 'My own note.' + String.fromCharCode(10))
  assert.deepEqual(await syncSkill(true, { home, port: 4711 }), [])
  assert.deepEqual(await syncSkill(false, { home, port: 4711 }), [])
  await writeFile(mine, text)
  assert.deepEqual(await syncSkill(false, { home, port: 4711 }), [mine])
  assert.deepEqual(await readdir(join(home, '.claude', 'skills')), [], 'its folder goes too')
  assert.equal(await readFile(join(home, '.agents', 'skills', 'b-side', 'SKILL.md'), 'utf8'), 'mine')
})

test('the agent skill never writes through a junction or link', async () => {
  const { mkdtemp, mkdir, readdir, symlink } = await import('node:fs/promises')
  const { join } = await import('node:path')
  const { tmpdir } = await import('node:os')
  const { syncSkill } = await import('../src/agent-skill.mjs')
  const home = await mkdtemp(join(tmpdir(), 'bside-skill-'))
  const elsewhere = await mkdtemp(join(tmpdir(), 'bside-elsewhere-'))
  await mkdir(join(home, '.claude', 'skills'), { recursive: true })
  await symlink(elsewhere, join(home, '.claude', 'skills', 'b-side'), 'junction')
  assert.deepEqual(await syncSkill(true, { home, port: 4711 }), [])
  assert.deepEqual(await readdir(elsewhere), [], 'nothing written where the junction points')
  // A junction one level up, at skills, too.
  const home2 = await mkdtemp(join(tmpdir(), 'bside-skill-'))
  await mkdir(join(home2, '.agents'))
  await symlink(elsewhere, join(home2, '.agents', 'skills'), 'junction')
  assert.deepEqual(await syncSkill(true, { home: home2, port: 4711 }), [])
  assert.deepEqual(await readdir(elsewhere), [])
})

test('play_collection: everything or a folder, shuffled unless asked not to', async () => {
  const f = fakeHandlers()
  const dj = createDj(f.handlers)
  const all = await dj.call('play_collection', {})
  assert.equal(all.text, 'Playing a random 5000 of the 7200 tracks in the whole collection, shuffled.')
  assert.deepEqual(f.calls.at(-1), ['player.playCollection', {}])
  const jazz = await dj.call('play_collection', { folder: 'Jazz', shuffle: false })
  assert.equal(jazz.text, 'Playing 2 tracks from the folder Jazz.')
  assert.deepEqual(f.calls.at(-1), ['player.playCollection', { folder: 'Jazz', shuffle: false }])
  assert.deepEqual(jazz.data, { ok: true, playing: 2, total: 2, folder: 'Jazz', shuffled: false })
  await assert.rejects(dj.call('play_collection', { folder: '  ' }), { code: 'invalid' })
  await assert.rejects(dj.call('play_collection', { shuffle: 'yes' }), { code: 'invalid' })
  await assert.rejects(dj.call('play_collection', { folder: 'Nowhere' }), { code: 'not_found' })
})
