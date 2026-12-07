// "Connect OneDrive" against a fake Microsoft (sign-in and Graph): the device code flow, renewing
// and losing the grant, Graph's guard rails, the OneDrive library (delta, names, covers, lyrics),
// My Clouds addresses, cloud playback through a one-off list, and that no token ever reaches a log,
// the plugin's storage, an answer to the panel or a file on disk.
import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import activate from '../worker.mjs'
import { AUTHORITY, createAuth, DEFAULT_VERIFY_URI, safeVerifyUri, SECRET_KEY } from '../src/cloud/auth.mjs'
import { createGraph, isDownloadUrl, isGraphUrl } from '../src/cloud/graph.mjs'
import { createCloudLibrary, tagsFromAudio, VIRTUAL_ROOT } from '../src/cloud/library.mjs'
import { createOneDrive } from '../src/cloud/onedrive.mjs'
import { redact } from '../src/cloud/redact.mjs'
import { createVault } from '../src/cloud/vault.mjs'
import { createLibrary } from '../src/library/index.mjs'
import { CHUNK_MS, cleanCloudLists, CLOUD_PREFIX, createPlayback, LINK_REFRESH_MS } from '../src/playback.mjs'

const SCRATCH = fileURLToPath(new URL('../scratch/', import.meta.url))
const dirs = []
async function tempDir() {
  await mkdir(SCRATCH, { recursive: true })
  const d = await mkdtemp(join(SCRATCH, 'tmp-od-'))
  dirs.push(d)
  return d
}
after(async () => {
  for (const d of dirs) await rm(d, { recursive: true, force: true })
})

const CLIENT = '11111111-2222-3333-4444-555555555555'
const STORAGE_GUID = '{6A8983B7-2720-46B7-A442-42648D27228B}'
// Recognisable fake credentials: none of these strings may appear anywhere B-Side writes.
const SECRETS = {
  device: 'DEVICECODE-secret-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
  access1: 'EwBAccessToken-ONE-secret-' + 'x'.repeat(40),
  access2: 'EwBAccessToken-TWO-secret-' + 'y'.repeat(40),
  refresh1: 'M.C5_BAY.Refresh-ONE-secret!' + 'z'.repeat(40),
  refresh2: 'M.C5_BAY.Refresh-TWO-secret!' + 'w'.repeat(40),
  tempauth: 'tempauth-secret-' + 'q'.repeat(40)
}
const leaks = (text) => Object.values(SECRETS).filter((s) => String(text).includes(s) || String(text).includes(s.slice(0, 24)))

const json = (status, body, headers = {}) => ({
  status,
  ok: status >= 200 && status < 300,
  headers: { get: (k) => headers[k.toLowerCase()] ?? null },
  json: async () => body,
  body: null,
  arrayBuffer: async () => new ArrayBuffer(0)
})
const bytes = (buf) => ({
  status: 200,
  ok: true,
  headers: { get: (k) => (k.toLowerCase() === 'content-length' ? String(buf.length) : null) },
  json: async () => ({}),
  body: null,
  arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
})

// ---------------------------------------------------------------- a fake OneDrive

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 0xff, 0xd9])
const LRC = Buffer.from('[00:01.00]Hey, hey\n[00:03.50]Bye bye bye\n')
const folder = (id, name, parent) => ({ id, name, folder: { childCount: 1 }, parentReference: { id: parent } })
const fileItem = (id, name, parent, extra = {}) => ({ id, name, file: { mimeType: 'x' }, size: 1000, lastModifiedDateTime: '2026-11-20T10:00:00Z', parentReference: { id: parent }, ...extra })
const TREE = {
  root: { id: 'R!27487', root: {}, name: 'root' },
  'R!27487': { id: 'R!27487', root: {}, name: 'root' },
  'M!s1': { ...folder('M!s1', 'Música', 'R!27487') },
  'H!s1': { ...folder('H!s1', 'Hi-Fi Collection - DLC', 'M!s1') },
  'X!s1': { ...folder('X!s1', 'Other', 'R!27487') }
}
const DELTA_1 = [
  { ...TREE['H!s1'] },
  folder('A!s1', 'Armando', 'H!s1'),
  folder('N!s1', '_NSYNC', 'A!s1'),
  folder('L!s1', '2000 - No Strings Attached', 'N!s1'),
  fileItem('J!s1', 'artist.jpg', 'N!s1', { size: JPEG.length }),
  fileItem('C!s1', 'cover.jpg', 'L!s1', { size: JPEG.length }),
  fileItem('T!s1', '01 Bye Bye Bye.flac', 'L!s1', { size: 26000000, audio: { title: 'Bye Bye Bye', artist: '*NSYNC', albumArtist: '*NSYNC', album: 'No Strings Attached', year: 2000, track: 1, duration: 200000, genre: 'Pop' } }),
  fileItem('T!s2', "02 It's Gonna Be Me.flac", 'L!s1', { size: 25000000 }),
  fileItem('Y!s1', '01 Bye Bye Bye.lrc', 'L!s1', { size: LRC.length }),
  folder('F!s1', '4 Strings', 'A!s1'),
  folder('G!s1', 'Take Me Away (Into The Night)', 'F!s1'),
  fileItem('T!s3', '01 Take Me Away.flac', 'G!s1')
]
const DELTA_2 = [
  { id: 'T!s2', deleted: { state: 'deleted' }, parentReference: { id: 'L!s1' } },
  fileItem('T!s4', '03 Space Cowboy.flac', 'L!s1')
]

// A FLAC file: STREAMINFO (44.1 kHz, 16 bits, stereo, 200 s), an optional PICTURE of `picture`
// bytes before the tags, the VORBIS_COMMENT, then `audio` bytes standing in for the audio.
const u32le = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(n)
  return b
}
const u32be = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function flac({ tags = {}, picture = 0, audio = 0 } = {}) {
  const block = (type, body, last = false) => {
    const h = Buffer.alloc(4)
    h[0] = (last ? 0x80 : 0) | type
    h.writeUIntBE(body.length, 1, 3)
    return Buffer.concat([h, body])
  }
  const si = Buffer.alloc(34)
  Object.assign(si, { 10: 0x0a, 11: 0xc4, 12: 0x42, 13: 0xf0 })
  si.writeUInt32BE(44100 * 200, 14)
  const entries = Object.entries(tags).map(([k, v]) => Buffer.from(`${k}=${v}`))
  const vc = Buffer.concat([u32le(4), Buffer.from('test'), u32le(entries.length), ...entries.flatMap((e) => [u32le(e.length), e])])
  const pic = picture && Buffer.concat([u32be(3), u32be(10), Buffer.from('image/jpeg'), u32be(0), Buffer.alloc(16), u32be(picture), Buffer.alloc(picture, 7)])
  return Buffer.concat([Buffer.from('fLaC'), block(0, si), ...(pic ? [block(6, pic)] : []), block(4, vc, true), Buffer.alloc(audio, 0x55)])
}
// A part of a file, as a download address answers a Range request.
const partial = (buf, range) => {
  const m = /^bytes=(\d+)-(\d+)$/.exec(range)
  const part = buf.subarray(Number(m[1]), Number(m[2]) + 1)
  return { ...bytes(part), status: 206 }
}

function fakeMicrosoft({ approveAfter = 1, deviceError = null, refreshError = null, downloadBase = 'https://download.example/', files = {} } = {}) {
  const calls = []
  let polls = 0
  let deltaRound = 0
  const state = { gone: false }
  const fetch = async (url, init = {}) => {
    const auth = init.headers?.authorization ?? null
    calls.push({ url, auth, method: init.method ?? 'GET', body: init.body ?? null, range: init.headers?.range ?? null })
    if (url === `${AUTHORITY}/devicecode`) {
      const form = new URLSearchParams(init.body)
      assert.equal(form.get('client_id'), CLIENT)
      assert.equal(form.get('scope'), 'Files.Read offline_access')
      return json(200, { device_code: SECRETS.device, user_code: 'ABCD-EFGH', verification_uri: 'https://microsoft.com/devicelogin', expires_in: 900, interval: 5, message: 'ignored' })
    }
    if (url === `${AUTHORITY}/token`) {
      const form = new URLSearchParams(init.body)
      if (form.get('grant_type') === 'refresh_token') {
        if (refreshError) return json(400, { error: refreshError, error_description: `AADSTS70000: bad grant ${SECRETS.refresh1}` })
        assert.ok([SECRETS.refresh1, SECRETS.refresh2].includes(form.get('refresh_token')))
        return json(200, { access_token: SECRETS.access2, refresh_token: SECRETS.refresh2, expires_in: 3600 })
      }
      assert.equal(form.get('device_code'), SECRETS.device)
      if (deviceError) return json(400, { error: deviceError })
      if (++polls <= approveAfter) return json(400, { error: 'authorization_pending', error_description: 'pending' })
      return json(200, { access_token: SECRETS.access1, refresh_token: SECRETS.refresh1, expires_in: 3600, token_type: 'Bearer' })
    }
    if (url.startsWith('https://download.example/')) {
      assert.equal(auth, null, 'a download URL never gets the token')
      if (url.includes('Y!s1')) return bytes(LRC)
      const id = decodeURIComponent(url.slice(downloadBase.length).split('/')[0])
      if (files[id]) return init.headers?.range ? partial(files[id], init.headers.range) : bytes(files[id])
      return bytes(JPEG)
    }
    assert.ok(url.startsWith('https://graph.microsoft.com/v1.0/'), url)
    assert.match(auth ?? '', /^Bearer EwBAccessToken/)
    const path = decodeURIComponent(new URL(url).pathname.replace('/v1.0', ''))
    if (path === '/me/drive/root') return json(200, TREE.root)
    if (path === '/me/drive/root/children') return json(200, { value: [TREE['M!s1'], TREE['X!s1'], fileItem('Z!s1', 'notes.txt', 'R!27487')] })
    if (path === '/me/drive/items/M!s1/children') return json(200, { value: [TREE['H!s1']] })
    if (path === '/me/drive/items/H!s1/delta') {
      if (url.includes('token=round2')) {
        if (state.gone) return json(410, { error: { code: 'resyncRequired' } })
        deltaRound = 2
        return json(200, { value: DELTA_2, '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/me/drive/items/H!s1/delta?token=round3' })
      }
      if (url.includes('token=round3')) return json(200, { value: [], '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/me/drive/items/H!s1/delta?token=round3' })
      // The first listing, in two pages.
      if (url.includes('page=2')) return json(200, { value: DELTA_1.slice(6), '@odata.deltaLink': 'https://graph.microsoft.com/v1.0/me/drive/items/H!s1/delta?token=round2' })
      return json(200, { value: DELTA_1.slice(0, 6), '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/drive/items/H!s1/delta?page=2' })
    }
    const item = /^\/me\/drive\/items\/([^/]+)$/.exec(path)
    if (item) {
      const id = item[1]
      // As OneDrive personal does: the download address only when nothing is selected.
      if (new URL(url).searchParams.get('$select')?.includes('downloadUrl')) return json(200, { id })
      if (!TREE[id] && !new URL(url).searchParams.get('$select')) return json(200, { id, '@microsoft.graph.downloadUrl': `${downloadBase}${id}/${SECRETS.tempauth}?tempauth=${SECRETS.tempauth}` })
      if (TREE[id]) return json(200, TREE[id])
      return json(404, { error: { code: 'itemNotFound' } })
    }
    return json(404, { error: { code: 'itemNotFound' } })
  }
  return { fetch, calls, state, get deltaRound() { return deltaRound } }
}

function memoryStore() {
  const data = new Map()
  return {
    data,
    get: async (k) => (data.has(k) ? data.get(k) : null),
    set: async (k, v) => void data.set(k, v),
    delete: async (k) => void data.delete(k),
    keys: async () => [...data.keys()]
  }
}

const noSleep = async () => {}

// A vault with its key in a scratch folder, and a secret store holding a sealed grant.
async function sealedStore(token) {
  const vault = createVault({ keyFile: join(await tempDir(), 'onedrive.key') })
  const secrets = memoryStore()
  if (token) secrets.data.set(SECRET_KEY, await vault.seal(token))
  return { vault, secrets }
}

// ---------------------------------------------------------------- sign-in

test('device code: the code to show, the grant kept only in secrets, the access token only in memory', async () => {
  const ms = fakeMicrosoft({ approveAfter: 2 })
  const { vault, secrets } = await sealedStore()
  const logs = []
  const auth = createAuth({ secrets, vault, protection: async () => 'os-keyring', clientId: CLIENT, fetch: ms.fetch, sleep: noSleep, log: (m) => logs.push(m) })
  assert.deepEqual(await auth.status(), { state: 'signed-out' })
  const shown = await auth.start()
  assert.deepEqual(Object.keys(shown).sort(), ['expiresAt', 'userCode', 'verifyUri'])
  assert.equal(shown.userCode, 'ABCD-EFGH')
  assert.equal(shown.verifyUri, 'https://microsoft.com/devicelogin')
  await auth.settled()
  assert.deepEqual(await auth.status(), { state: 'signed-in' })
  assert.deepEqual([...secrets.data.keys()], [SECRET_KEY])
  // Sealed: what Orca stores (and the panel could read) is useless without the worker's key.
  assert.deepEqual(leaks(secrets.data.get(SECRET_KEY)), [])
  assert.equal(await vault.open(secrets.data.get(SECRET_KEY)), SECRETS.refresh1)
  assert.equal(await auth.token(), SECRETS.access1)
  // Three polls: two "pending", then the grant.
  assert.equal(ms.calls.filter((c) => c.url.endsWith('/token')).length, 3)
  assert.deepEqual(leaks(logs.join('\n')), [])
})

test('device code: declined, expired and slow_down end or pace the wait; nothing is stored', async () => {
  for (const [error, code] of [['authorization_declined', 'declined'], ['expired_token', 'expired'], ['bad_verification_code', 'auth_failed']]) {
    const ms = fakeMicrosoft({ deviceError: error })
    const { vault, secrets } = await sealedStore()
    const auth = createAuth({ secrets, vault, clientId: CLIENT, fetch: ms.fetch, sleep: noSleep })
    await auth.start()
    await auth.settled()
    assert.deepEqual(await auth.status(), { state: 'signed-out', error: code })
    assert.equal(secrets.data.size, 0)
  }
  const waits = []
  let n = 0
  const fetch = async (url, init) => {
    if (url.endsWith('/devicecode')) return json(200, { device_code: SECRETS.device, user_code: 'WXYZ-1234', verification_uri: 'https://microsoft.com/devicelogin', expires_in: 900, interval: 5 })
    return ++n === 1 ? json(400, { error: 'slow_down' }) : json(200, { access_token: SECRETS.access1, refresh_token: SECRETS.refresh1, expires_in: 3600 })
  }
  const auth = createAuth({ ...(await sealedStore()), clientId: CLIENT, fetch, sleep: async (ms) => void waits.push(ms) })
  await auth.start()
  await auth.settled()
  assert.deepEqual(waits, [5000, 10000])
})

test('sign-in refuses without a client id or a protected secret store', async () => {
  const ms = fakeMicrosoft()
  const none = createAuth({ secrets: memoryStore(), clientId: '', fetch: ms.fetch })
  assert.deepEqual(await none.status(), { state: 'unconfigured' })
  await assert.rejects(none.start(), { code: 'unconfigured' })
  const bare = createAuth({ secrets: memoryStore(), protection: async () => 'unavailable', clientId: CLIENT, fetch: ms.fetch })
  await assert.rejects(bare.start(), { code: 'no_keyring' })
  const noSecrets = createAuth({ secrets: null, clientId: CLIENT, fetch: ms.fetch })
  await assert.rejects(noSecrets.start(), { code: 'no_keyring' })
  assert.equal(ms.calls.length, 0, 'nothing reached Microsoft')
})

test('only Microsoft sign-in pages are offered; a code is letters, digits and dashes', () => {
  assert.equal(safeVerifyUri('https://microsoft.com/devicelogin'), 'https://microsoft.com/devicelogin')
  assert.equal(safeVerifyUri('https://www.microsoft.com/link'), 'https://www.microsoft.com/link')
  for (const bad of ['http://microsoft.com/devicelogin', 'https://evil.example/devicelogin', 'https://microsoft.com.evil.example/', 'https://user:pw@microsoft.com/', 'javascript:alert(1)', null]) assert.equal(safeVerifyUri(bad), DEFAULT_VERIFY_URI, String(bad))
})

test('renewing: a new grant replaces the old; a revoked one is forgotten and signs out', async () => {
  let t = 0
  const ms = fakeMicrosoft()
  const { vault, secrets } = await sealedStore(SECRETS.refresh1)
  const auth = createAuth({ secrets, vault, clientId: CLIENT, fetch: ms.fetch, now: () => t })
  assert.equal(await auth.token(), SECRETS.access2)
  assert.equal(await vault.open(secrets.data.get(SECRET_KEY)), SECRETS.refresh2, 'the rotated grant is kept')
  assert.equal(await auth.token(), SECRETS.access2, 'cached while valid')
  t += 3600 * 1000
  assert.equal(await auth.token(), SECRETS.access2)
  assert.equal(ms.calls.length, 2)

  const logs = []
  const revoked = fakeMicrosoft({ refreshError: 'invalid_grant' })
  const { vault: v2, secrets: s2 } = await sealedStore(SECRETS.refresh1)
  const a2 = createAuth({ secrets: s2, vault: v2, clientId: CLIENT, fetch: revoked.fetch, log: (m) => logs.push(m) })
  await assert.rejects(a2.token(), (e) => e.code === 'signed_out' && leaks(e.message).length === 0)
  assert.equal(s2.data.size, 0)
  assert.deepEqual(await a2.status(), { state: 'signed-out', error: 'revoked' })
  assert.deepEqual(leaks(logs.join('\n')), [], 'the error description holding a token is never logged')
})

test('sign out forgets the grant', async () => {
  const { vault, secrets } = await sealedStore(SECRETS.refresh1)
  const auth = createAuth({ secrets, vault, clientId: CLIENT, fetch: fakeMicrosoft().fetch })
  await auth.token()
  await auth.signOut()
  assert.equal(secrets.data.size, 0)
  await assert.rejects(auth.token(), { code: 'signed_out' })
})

test('a grant stored without the worker key opens as nothing, and a tampered one too', async () => {
  const { vault } = await sealedStore()
  assert.equal(await vault.open(SECRETS.refresh1), null, 'plain text is not a sealed grant')
  const sealed = await vault.seal(SECRETS.refresh1)
  assert.equal(await vault.open(sealed.slice(0, -4) + 'AAAA'), null)
  const other = (await sealedStore()).vault
  assert.equal(await other.open(sealed), null, 'another key')
})

test('signing out while a renewal is in flight stores nothing again', async () => {
  let release
  const gate = new Promise((r) => (release = r))
  const { vault, secrets } = await sealedStore(SECRETS.refresh1)
  const fetch = async (url, init) => {
    await gate
    return json(200, { access_token: SECRETS.access2, refresh_token: SECRETS.refresh2, expires_in: 3600 })
  }
  const auth = createAuth({ secrets, vault, clientId: CLIENT, fetch })
  const renewing = auth.token()
  await new Promise((r) => setImmediate(r))
  const out = auth.signOut()
  release()
  await assert.rejects(renewing, { code: 'signed_out' })
  await out
  assert.equal(secrets.data.size, 0, 'the rotated grant was not written back')
  assert.deepEqual(await auth.status(), { state: 'signed-out' })
  await assert.rejects(auth.token(), { code: 'signed_out' })
})

test('signing out while the sign-in wait is answered stores nothing', async () => {
  let release
  const gate = new Promise((r) => (release = r))
  const { vault, secrets } = await sealedStore()
  const fetch = async (url) => {
    if (url.endsWith('/devicecode')) return json(200, { device_code: SECRETS.device, user_code: 'ABCD-EFGH', verification_uri: 'https://microsoft.com/devicelogin', expires_in: 900, interval: 1 })
    await gate
    return json(200, { access_token: SECRETS.access1, refresh_token: SECRETS.refresh1, expires_in: 3600 })
  }
  const auth = createAuth({ secrets, vault, clientId: CLIENT, fetch, sleep: noSleep })
  await auth.start()
  const done = auth.settled()
  await new Promise((r) => setImmediate(r))
  await auth.signOut()
  release()
  await done
  assert.equal(secrets.data.size, 0)
  assert.deepEqual(await auth.status(), { state: 'signed-out' })
})

// ---------------------------------------------------------------- Graph

test('Graph: the token goes only to graph.microsoft.com v1.0; downloads go without it', async () => {
  assert.equal(isGraphUrl('https://graph.microsoft.com/v1.0/me/drive'), true)
  for (const u of ['http://graph.microsoft.com/v1.0/x', 'https://graph.microsoft.com/beta/x', 'https://graph.microsoft.com.evil/v1.0/x', 'https://evil.example/v1.0/x', 'https://u:p@graph.microsoft.com/v1.0/x']) assert.equal(isGraphUrl(u), false, u)
  assert.equal(isDownloadUrl('https://public.bn.files.1drv.com/x?tempauth=1'), true)
  assert.equal(isDownloadUrl('http://public.bn.files.1drv.com/x'), false)
  assert.equal(isDownloadUrl('https://graph.microsoft.com/v1.0/x'), false)
  const sent = []
  const graph = createGraph({ auth: { token: async () => SECRETS.access1, invalidate() {} }, fetch: async (url, init) => (sent.push({ url, init }), json(200, {})) })
  await assert.rejects(graph.get('https://evil.example/v1.0/me'), { code: 'invalid' })
  await assert.rejects(graph.download('https://graph.microsoft.com/v1.0/me'), { code: 'invalid' })
  assert.equal(sent.length, 0)
})

test('Graph: a refused token is renewed once; throttling waits as asked; errors carry no URL', async () => {
  let n = 0
  let invalidated = 0
  const waits = []
  const graph = createGraph({
    auth: { token: async () => SECRETS.access1, invalidate: () => invalidated++ },
    sleep: async (ms) => void waits.push(ms),
    fetch: async () => {
      n++
      if (n === 1) return json(401, {})
      if (n === 2) return json(429, {}, { 'retry-after': '3' })
      return json(200, { ok: 1 })
    }
  })
  assert.deepEqual(await graph.get('/me/drive'), { ok: 1 })
  assert.equal(invalidated, 1)
  assert.deepEqual(waits, [3000])
  const failing = createGraph({ auth: { token: async () => SECRETS.access1, invalidate() {} }, fetch: async () => json(403, {}) })
  await assert.rejects(failing.get('/me/drive/items/x?tempauth=zz'), (e) => e.code === 'forbidden' && !/tempauth|graph\.microsoft/.test(e.message))
})

test('Graph: a download stops at its size cap', async () => {
  const big = Buffer.alloc(5000, 1)
  const graph = createGraph({ auth: { token: async () => '', invalidate() {} }, fetch: async () => bytes(big) })
  assert.equal(await graph.download('https://download.example/x', { maxBytes: 1000 }), null)
  assert.equal((await graph.download('https://download.example/x', { maxBytes: 10000 })).length, 5000)
})

// ---------------------------------------------------------------- the OneDrive library

async function connected({ ms = fakeMicrosoft(), storage = memoryStore() } = {}) {
  const dir = await tempDir()
  const secrets = memoryStore()
  secrets.data.set(SECRET_KEY, await createVault({ keyFile: join(dir, 'onedrive.key') }).seal(SECRETS.refresh1))
  const logs = []
  const od = createOneDrive({ secrets, storage, protection: async () => 'os-keyring', clientId: CLIENT, fetch: ms.fetch, sleep: noSleep, dir: join(dir, 'cloud'), log: (m) => logs.push(m) })
  return { od, ms, dir, secrets, storage, logs }
}

test('choosing folders: browse shows folders only; the chosen one is listed with delta, in pages', async () => {
  const { od, storage } = await connected()
  const top = await od.handlers['onedrive.browse']({})
  assert.deepEqual(top.folders.map((f) => f.name), ['Música', 'Other'])
  assert.equal(top.folder.id, null)
  const inside = await od.handlers['onedrive.browse']({ id: 'M!s1' })
  assert.deepEqual(inside.folders.map((f) => [f.id, f.name]), [['H!s1', 'Hi-Fi Collection - DLC']])
  for (const id of ['../../me', '..', '.', '!x']) await assert.rejects(od.handlers['onedrive.browse']({ id }), { code: 'invalid' }, id)
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  const st = await od.handlers['onedrive.status']()
  assert.equal(st.state, 'signed-in')
  assert.deepEqual(st.folders, [{ id: 'H!s1', name: 'Hi-Fi Collection - DLC', tracks: 3 }])
  assert.deepEqual(storage.data.get('onedrive'), { folders: [{ id: 'H!s1', name: 'Hi-Fi Collection - DLC' }] })
  const paths = od.cloud.records().map((r) => r.path)
  assert.ok(paths.includes(`${VIRTUAL_ROOT}H!s1\\Armando\\_NSYNC\\2000 - No Strings Attached\\01 Bye Bye Bye.flac`))
  assert.ok(paths.every((p) => p.startsWith(VIRTUAL_ROOT)))
})

test('the library model: artist and album from the folders, tags from OneDrive, cover and artist picture', async () => {
  const { od, dir } = await connected()
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  const thumbs = []
  const helper = { request: async (cmd, args) => (cmd === 'musicFolder' ? null : cmd === 'thumb' ? (thumbs.push(args.path), JPEG.toString('base64')) : null) }
  const library = createLibrary({ helper, cacheDir: join(dir, 'cache'), cloud: od.cloud })
  await library.ensureLoaded()
  const { albums } = await library.handlers['library.albums']()
  assert.deepEqual(albums.map((a) => [a.artist, a.title, a.tracks, a.cloudOnly]), [
    ['*NSYNC', 'No Strings Attached', 2, true],
    ['4 Strings', 'Take Me Away (Into The Night)', 1, true]
  ])
  const nsync = albums[0]
  const { tracks } = await library.handlers['library.album']({ id: nsync.id })
  assert.deepEqual(tracks.map((t) => [t.number, t.title, t.lyrics]), [[1, 'Bye Bye Bye', true], [2, "It's Gonna Be Me", false]])
  // The cover is cloud.jpg, downloaded once (without the token) and shrunk by the helper.
  const img = await library.handlers['library.image']({ id: nsync.cover })
  assert.match(img.dataUrl, /^data:image\/jpeg;base64,/)
  assert.equal(thumbs.length, 1)
  assert.ok(thumbs[0].startsWith(join(dir, 'cloud', 'files')), 'the helper reads the downloaded copy')
  assert.equal((await readdir(join(dir, 'cloud', 'thumbs'))).length, 1, 'its thumbnail is kept with the OneDrive files')
  assert.equal((await readdir(join(dir, 'cache')).catch(() => [])).includes('images'), false, 'not among the local thumbnails')
  const { artists } = await library.handlers['library.artists']()
  assert.ok(artists.find((a) => a.name === '*NSYNC').image, 'artist.jpg in the artist folder')
  // Search, without any download.
  const hits = await library.handlers['library.search']({ q: 'bye' })
  assert.deepEqual(hits.tracks.map((t) => t.title), ['Bye Bye Bye'])
  // Nothing the panel gets holds a path or an item id.
  const answer = JSON.stringify([albums, tracks, artists, hits])
  assert.doesNotMatch(answer, /b-side-onedrive|T!s1|H!s1/)
})

test('a later sync fetches only what changed; a forgotten delta lists everything again', async () => {
  const { od } = await connected()
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  await od.cloud.sync() // round 2: one deleted, one new
  const names = od.cloud.records().filter((r) => r.kind === 'audio').map((r) => r.path.split('\\').pop()).sort()
  assert.deepEqual(names, ['01 Bye Bye Bye.flac', '01 Take Me Away.flac', '03 Space Cowboy.flac'])

  const again = await connected()
  await again.od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await again.od.cloud.sync()
  again.ms.state.gone = true
  await again.od.cloud.sync() // 410 on round 2: the first listing again
  assert.equal(again.od.cloud.records().filter((r) => r.kind === 'audio').length, 3)
  assert.equal(again.od.cloud.status().error, null)
})

test('Graph: a part of a download goes without the token; a server ignoring Range is cut to it', async () => {
  const file = Buffer.from('0123456789abcdef')
  const seen = []
  const fetch = async (url, init = {}) => {
    seen.push(init.headers ?? {})
    return init.headers?.range && url.includes('ranged') ? partial(file, init.headers.range) : bytes(file)
  }
  const graph = createGraph({ auth: { token: async () => SECRETS.access1, invalidate() {} }, fetch, sleep: noSleep })
  assert.equal((await graph.range('https://download.example/ranged', 4, 3)).toString(), '456')
  assert.equal((await graph.range('https://download.example/whole', 4, 3)).toString(), '456', 'a 200 answer is cut to the range')
  assert.equal((await graph.range('https://download.example/ranged', 14, 10)).toString(), 'ef', 'fewer bytes at the end')
  await assert.rejects(graph.range('https://graph.microsoft.com/v1.0/me/drive/root', 0, 10), { code: 'invalid' })
  assert.deepEqual(seen.map((h) => [h.range, h.authorization]), [['bytes=4-6', undefined], ['bytes=4-6', undefined], ['bytes=14-23', undefined]])
})

test('genres, numbers and durations come from the files: their first bytes, read once with Range requests', async () => {
  const files = {
    'T!s1': flac({ tags: { TITLE: 'Bye Bye Bye', ARTIST: '*NSYNC', ALBUMARTIST: '*NSYNC', ALBUM: 'No Strings Attached', TRACKNUMBER: '1', GENRE: 'Pop;Dance' }, picture: 300 * 1024, audio: 2 * 1024 * 1024 }),
    'T!s2': flac({ tags: { TITLE: "It's Gonna Be Me", ALBUMARTIST: '*NSYNC', ALBUM: 'No Strings Attached', TRACKNUMBER: '2', GENRE: 'Pop' }, audio: 1024 * 1024 }),
    'T!s3': flac({ tags: { GENRE: 'Trance', DATE: '2001' }, audio: 512 * 1024 }),
    'T!s4': flac({ tags: { TITLE: 'Space Cowboy', ALBUM: 'No Strings Attached', TRACKNUMBER: '3', GENRE: 'Pop' } })
  }
  const ms = fakeMicrosoft({ files })
  const { od, dir, storage } = await connected({ ms })
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  await od.cloud.idle()
  const audioCalls = (from = 0) => ms.calls.slice(from).filter((c) => /^https:\/\/download\.example\/T!/.test(c.url))
  // Only ranges, never the whole file, and only the first bytes (and the block after the picture).
  for (const c of audioCalls()) assert.match(c.range ?? '', /^bytes=\d+-\d+$/, 'a track is never downloaded whole')
  const served = (id) => audioCalls().filter((c) => c.url.includes(id)).reduce((n, c) => {
    const [a, b] = c.range.slice(6).split('-').map(Number)
    return n + Math.max(0, Math.min(b + 1, files[id].length) - a)
  }, 0)
  assert.ok(served('T!s1') < 256 * 1024, `T!s1: ${served('T!s1')} of ${files['T!s1'].length} bytes`)

  const library = createLibrary({ helper: { request: async () => null }, cacheDir: join(dir, 'cache'), cloud: od.cloud })
  await library.ensureLoaded()
  const { genres } = await library.handlers['library.genres']()
  assert.deepEqual(genres.map((g) => [g.name, g.albums, g.tracks]), [['Dance', 1, 2], ['Pop', 1, 2], ['Trance', 1, 1]])
  const nsync = (await library.handlers['library.albums']()).albums.find((a) => a.title === 'No Strings Attached')
  const { tracks } = await library.handlers['library.album']({ id: nsync.id })
  assert.deepEqual(tracks.map((t) => [t.number, t.title, t.durationMs, t.bits]), [[1, 'Bye Bye Bye', 200000, 16], [2, "It's Gonna Be Me", 200000, 16]])
  assert.equal((await library.handlers['library.albums']({ genre: 'trance' })).albums.length, 1)

  // A later sync reads only the new file; the tags are kept in the index for the next worker.
  const before = ms.calls.length
  await od.cloud.sync()
  await od.cloud.idle()
  assert.deepEqual([...new Set(audioCalls(before).map((c) => c.url.split('/')[3]))], ['T!s4'])
  const next = createCloudLibrary({ graph: od.graph, storage, dir: join(dir, 'cloud') })
  await next.ensureLoaded()
  const kept = next.records().filter((r) => r.kind === 'audio').map((r) => [r.tags.title ?? '', r.tags.genres]).sort()
  assert.deepEqual(kept, [['', ['Trance']], ['Bye Bye Bye', ['Pop', 'Dance']], ['Space Cowboy', ['Pop']]])
  assert.equal(JSON.stringify(next.records()).includes('picture'), false, 'no embedded picture place is kept')
})

test('a cloud file whose tags cannot be read is tried a few times, then left to its folder names', async () => {
  const ms = fakeMicrosoft()
  const tried = []
  const broken = { ...ms, fetch: async (url, init) => (/download\.example\/T!/.test(url) ? (tried.push(url), json(500, {})) : ms.fetch(url, init)) }
  const { od, logs } = await connected({ ms: broken })
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  for (let i = 0; i < 4; i++) {
    await od.cloud.sync()
    await od.cloud.idle()
  }
  assert.equal(tried.filter((u) => u.includes('T!s3')).length, 3)
  assert.equal(od.cloud.records().find((r) => r.path.endsWith('01 Take Me Away.flac')).tags, null, 'folder and file names stand in')
  assert.ok(logs.some((m) => /tags of \d+ of \d+ tracks could not be read/.test(m)))
  assert.deepEqual(leaks(logs.join('\n')), [])
})

test("tags from OneDrive's audio facet, only what it has", () => {
  assert.deepEqual(tagsFromAudio({ title: ' Song ', track: 3, year: 1999, duration: 61234.4, genre: 'Pop', bitrate: 900 }, 'x.flac'), {
    title: 'Song', artist: '', albumArtist: '', album: '', year: 1999, number: 3, disc: null, genres: ['Pop'], durationMs: 61234, codec: 'FLAC', lossless: true
  })
  assert.equal(tagsFromAudio(null, 'x.flac'), null)
})

test('playing goes through a download link; a My Clouds address of the same file is recognised', async () => {
  const { od, storage } = await connected()
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  const path = `${VIRTUAL_ROOT}H!s1\\Armando\\_NSYNC\\2000 - No Strings Attached\\01 Bye Bye Bye.flac`
  const first = await od.cloud.playEntry(path)
  assert.equal(first.kind, 'url')
  assert.equal(od.cloud.pathOf(first.entry), path, 'the playing link maps back to the track')
  // AIMP's own address for that file (its My Clouds tab): ids before names, the file's id last.
  assert.equal(od.cloud.pathOf(`cloud://${STORAGE_GUID}/Root/M!s1/Música/H!s1/Hi-Fi Collection - DLC/A!s1/Armando/N!s1/_NSYNC/L!s1/2000 - No Strings Attached/T!s1.flac`), path)
  assert.equal(od.cloud.pathOf(`cloud://${STORAGE_GUID}/Root/X!1/Other/Z!9.flac`), null)
  assert.deepEqual(Object.keys(storage.data.get('onedrive')), ['folders'], 'nothing about My Clouds is kept')
})

test('only an https download address goes to AIMP', async () => {
  for (const base of ['file:///C:/Users/x/', '\\\\host\\share\\', 'http://download.example/', 'https://graph.microsoft.com/v1.0/']) {
    const { od } = await connected({ ms: fakeMicrosoft({ downloadBase: base }) })
    await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
    await od.cloud.sync()
    await assert.rejects(od.cloud.playEntry(`${VIRTUAL_ROOT}H!s1\\Armando\\_NSYNC\\2000 - No Strings Attached\\01 Bye Bye Bye.flac`), { code: 'graph_error' }, base)
  }
})

test('disconnect forgets the grant, the folders, the index and the downloaded files', async () => {
  const { od, secrets, storage, dir } = await connected()
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  await od.cloud.sync()
  assert.ok(await od.cloud.localCopy(`${VIRTUAL_ROOT}H!s1\\Armando\\_NSYNC\\2000 - No Strings Attached\\cover.jpg`))
  const st = await od.handlers['onedrive.disconnect']()
  assert.equal(st.state, 'signed-out')
  assert.equal(secrets.data.size, 0)
  assert.equal(storage.data.has('onedrive'), false)
  assert.deepEqual(await readdir(dir), [], 'the cloud folder (index, pictures, thumbnails) and the key are gone')
  assert.equal(od.cloud.records().length, 0)
})

// ---------------------------------------------------------------- playing cloud tracks

// An AIMP with one playlist: opening a file starts a fresh one (AIMP's "Default"), /INSERT appends a
// list's entries, Next and Previous move through it. A web address reports no file name (AIMP 4.60
// with OneDrive links) unless `named`; its track number comes from `numberOf`.
function fakeAimp({ named = false, numberOf = () => 0, albumOf = () => '', msOf = () => 0 } = {}) {
  const s = { list: [], idx: -1, state: 'stopped', positionMs: 0, mute: false, shuffle: false, lists: [], opened: [], inserted: [], calls: [] }
  return {
    s,
    call: async (cmd, args) => {
      s.calls.push(cmd)
      const e = s.list[s.idx]
      const web = typeof e === 'string' && /^https?:/i.test(e)
      switch (cmd) {
        case 'state':
          return { running: true, state: s.state, positionMs: s.positionMs, mute: s.mute, shuffle: s.shuffle, track: { active: Boolean(e), fileName: e ? (web && !named ? '' : e) : '', trackNumber: web ? numberOf(e) : 0, album: web ? albumOf(e) : '', durationMs: web ? msOf(e) : 0 } }
        case 'openFile':
          assert.doesNotMatch(args.path, /\.m3u8$/i, 'opening a list adds an AIMP playlist tab')
          s.opened.push(args.path)
          s.list = [args.path]
          s.idx = 0
          s.state = 'playing'
          s.positionMs = 0
          return 'store'
        case 'insertFile': {
          const text = await readFile(args.path, 'utf8')
          s.lists.push(text)
          s.inserted.push(args.path)
          s.list.push(...text.split('\n').filter((l) => l && !l.startsWith('#')))
          return 'store'
        }
        case 'next':
        case 'previous':
          s.idx = Math.min(Math.max(s.idx + (cmd === 'next' ? 1 : -1), 0), s.list.length - 1)
          s.positionMs = 0
          return true
        case 'mute':
          s.mute = args.on
          return true
        case 'shuffle':
          s.shuffle = args.on
          return true
        case 'seek':
          s.positionMs = args.positionMs
          return true
        case 'pause':
          s.state = s.state === 'paused' ? 'playing' : 'paused'
          return true
        default:
          return null
      }
    }
  }
}

const link = (path) => ({ kind: 'url', entry: `https://download.example/${path.split('\\').pop().replace(/ /g, '_')}?tempauth=${SECRETS.tempauth}` })
const numberIn = (url) => Number(/\/(\d+)_/.exec(url)?.[1] ?? 0)
const cloudAlbum = (n, ms = 4 * 60000) => Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, path: `${VIRTUAL_ROOT}F!1\\Art\\Alb\\${String(i + 1).padStart(2, '0')} T${i + 1}.flac`, cloud: true, number: i + 1, durationMs: ms, title: `T${i + 1}`, artist: 'A' }))
const playing = (aimp) => aimp.s.list[aimp.s.idx]

test('a cloud album plays from the chosen track in one AIMP playlist, and Previous reaches the tracks before it', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(3)
  const timers = []
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: (ms, fn) => timers.push(fn) })
  await playback.playAlbum({ albumId: 'l1', trackId: 't2' })
  assert.equal(aimp.s.opened.length, 1, 'one file opened, no list: no new playlist tab')
  assert.match(aimp.s.opened[0], /[\\/]B-Side\.wav$/, "B-Side's silence starts a fresh playlist")
  assert.deepEqual(aimp.s.list.slice(1).map((l) => l.split('?')[0]), ['https://download.example/01_T1.flac', 'https://download.example/02_T2.flac', 'https://download.example/03_T3.flac'])
  assert.match(playing(aimp), /02_T2/, 'AIMP plays the chosen track')
  assert.equal(aimp.s.mute, false, 'muted while stepping, then put back')
  assert.equal(playback.cloudGuess({ trackNumber: 2 }), 't2')
  await aimp.call('previous', {})
  assert.match(playing(aimp), /01_T1/, 'Previous goes back to the first track')
  // The silence before the first track is skipped on the next look.
  await aimp.call('previous', {})
  await playback.tick()
  assert.match(playing(aimp), /01_T1/)
  const silence = await readFile(join(dir, 'B-Side.wav'))
  assert.equal(silence.subarray(0, 4).toString(), 'RIFF')
  await Promise.all(timers.map((fn) => fn()))
  assert.deepEqual((await readdir(dir)).sort(), ['B-Side.wav', 'cloud-queue.json'], 'the lists (with their short-lived links) are gone')
  // "Add to queue" on a cloud queue that is all in AIMP appends the new tracks at once.
  await playback.enqueue({ trackIds: ['t3'], mode: 'end' })
  assert.equal(aimp.s.inserted.length, 2)
  assert.equal(aimp.s.list.length, 5)
})

test('a long cloud queue gets its links in chunks while it plays', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(30, 5 * 60000)
  let clock = 1e6
  let asked = 0
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => (asked++, link(p)), dir, sleep: noSleep, now: () => clock, later: () => {} })
  await playback.playAlbum({ albumId: 'l1', trackId: 't1' })
  assert.equal(aimp.s.list.length - 1, 8, `about ${CHUNK_MS / 60000} minutes of music get links`)
  assert.equal(asked, 8, 'one link per track of the chunk, not 30')
  // AIMP reaches the second to last track of the chunk: the next chunk follows.
  aimp.s.idx = 7
  clock += 35 * 60000
  await playback.tick()
  assert.equal(aimp.s.list.length - 1, 16)
  assert.match(aimp.s.list[9], /09_T9/, 'in order, after the first chunk')
  assert.equal(playback.cloudGuess({ trackNumber: 9 }), 't9')
  // Not again before it is needed, nor more often than every few seconds.
  aimp.s.idx = 8
  clock += 1000
  assert.equal(playback.tick(), null)
  clock += 10000
  await playback.tick()
  assert.equal(aimp.s.list.length - 1, 16)
})

test('the next links never land in a list that is not B-Side’s: AIMP is checked again right before', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(30, 5 * 60000)
  let clock = 1e6
  let switchAway = false
  const cloudEntry = async (p) => {
    // While the links come, the person opens a file of their own in AIMP.
    if (switchAway) Object.assign(aimp.s, { list: ['C:\\Music\\mine.flac'], idx: 0, state: 'playing' })
    return link(p)
  }
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry, dir, sleep: noSleep, now: () => clock, later: () => {} })
  await playback.playAlbum({ albumId: 'l1', trackId: 't1' })
  aimp.s.idx = 7
  clock += 60000
  switchAway = true
  await playback.tick()
  assert.equal(aimp.s.inserted.length, 1, 'no second /INSERT into their list')
  assert.deepEqual(aimp.s.list, ['C:\\Music\\mine.flac'])
})

test('a OneDrive link is told apart by album and length when numbers repeat or are missing', async () => {
  const dir = await tempDir()
  const tracks = [
    { id: 'a1', path: `${VIRTUAL_ROOT}F!1\\X\\One\\01 a.flac`, cloud: true, number: 1, album: 'One', durationMs: 200000, title: 'a', artist: 'X' },
    { id: 'b1', path: `${VIRTUAL_ROOT}F!1\\X\\Two\\01 b.flac`, cloud: true, number: 1, album: 'Two', durationMs: 150000, title: 'b', artist: 'X' },
    { id: 'c0', path: `${VIRTUAL_ROOT}F!1\\X\\Two\\c.flac`, cloud: true, number: null, album: 'Two', durationMs: 90000, title: 'c', artist: 'X' }
  ]
  const info = { '01_a.flac': ['One', 200000, 1], '01_b.flac': ['Two', 150500, 1], 'c.flac': ['Two', 90000, 0] }
  const of = (url, i) => info[url.split('/').pop().split('?')[0]][i]
  const aimp = fakeAimp({ albumOf: (u) => of(u, 0), msOf: (u) => of(u, 1), numberOf: (u) => of(u, 2) })
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => tracks, albumTracks: async () => tracks, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await playback.playTracks({ trackIds: ['a1', 'b1', 'c0'], startIndex: 1 })
  assert.equal(playback.cloudGuess({ trackNumber: 1, album: 'Two', durationMs: 150500 }), 'b1')
  assert.equal(playback.cloudGuess({ trackNumber: 1, album: 'One', durationMs: 200000 }), 'a1')
  assert.equal(playback.cloudGuess({ trackNumber: 0, album: 'Two', durationMs: 90000 }), 'c0', 'no number: album and length')
  assert.equal(playback.cloudGuess({ trackNumber: 0, album: '', durationMs: 0 }), null, 'nothing to go by')
  // Same number and album, lengths 1 s apart: the closest length wins.
  const twins = [
    { id: 'p1', path: `${VIRTUAL_ROOT}F!1` + String.fromCharCode(92) + 'p1.flac', cloud: true, number: 1, album: 'Same', durationMs: 180000 },
    { id: 'q1', path: `${VIRTUAL_ROOT}F!1` + String.fromCharCode(92) + 'q1.flac', cloud: true, number: 1, album: 'Same', durationMs: 181000 }
  ]
  const aimp2 = fakeAimp({ albumOf: () => 'Same', numberOf: () => 1, msOf: (u) => (u.includes('q1') ? 181000 : 180000) })
  const p2 = createPlayback({ call: aimp2.call, resolveTracks: async () => twins, albumTracks: async () => twins, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await p2.playTracks({ trackIds: ['p1', 'q1'], startIndex: 0 })
  assert.equal(p2.cloudGuess({ trackNumber: 1, album: 'Same', durationMs: 181000 }), 'q1')
  assert.equal(p2.cloudGuess({ trackNumber: 1, album: 'Same', durationMs: 180000 }), 'p1')
  // 300 ms apart: the exact length still wins; an unknown length never beats a known one.
  twins[1].durationMs = 180300
  await p2.playTracks({ trackIds: ['p1', 'q1'], startIndex: 0 })
  assert.equal(p2.cloudGuess({ trackNumber: 1, album: 'Same', durationMs: 180300 }), 'q1')
  twins[0].durationMs = null
  await p2.playTracks({ trackIds: ['p1', 'q1'], startIndex: 0 })
  assert.equal(p2.cloudGuess({ trackNumber: 1, album: 'Same', durationMs: 180300 }), 'q1')
  // A Next that does not advance, between two tracks 1 s apart: B-Side notices and steps again.
  twins[0].durationMs = 180000
  twins[1].durationMs = 181000
  const aimp3 = fakeAimp({ albumOf: () => 'Same', numberOf: () => 1, msOf: (u) => (u.includes('q1') ? 181000 : 180000) })
  let skipOne = 2 // the stub's Next lands on p1; the next one is lost
  const call3 = async (cmd, args) => (cmd === 'next' && --skipOne === 0 ? true : aimp3.call(cmd, args))
  const p3 = createPlayback({ call: call3, resolveTracks: async () => twins, albumTracks: async () => twins, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await p3.playTracks({ trackIds: ['p1', 'q1'], startIndex: 1 })
  assert.match(aimp3.s.list[aimp3.s.idx], /q1/)
})

test('a rebuild or a "play next" never replaces a playlist AIMP switched to while the links came', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(4)
  let clock = 1e6
  let switchAway = false
  const mine = ['C:', 'Music', 'mine.flac'].join(String.fromCharCode(92))
  const cloudEntry = async (p) => {
    if (switchAway) Object.assign(aimp.s, { list: [mine], idx: 0, state: 'paused' })
    return link(p)
  }
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry, dir, sleep: noSleep, now: () => clock, later: () => {} })
  await playback.playAlbum({ albumId: 'l1', trackId: 't2' })
  aimp.s.state = 'paused'
  clock += LINK_REFRESH_MS + 60000
  switchAway = true
  await playback.tick()
  assert.equal(aimp.s.opened.length, 1, 'no rebuild over their file')
  assert.deepEqual(aimp.s.list, [mine])
  // "Play next" while the links come: refused, nothing changes.
  switchAway = false
  await playback.playAlbum({ albumId: 'l1', trackId: 't2' })
  switchAway = true
  await assert.rejects(playback.enqueue({ trackIds: ['t4'], mode: 'next' }), { code: 'aimp_error' })
  assert.deepEqual(aimp.s.list, [mine])
})

test('a play started from OneDrive stops if AIMP switches to something else before the steps', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(4)
  const mine = ['C:', 'Music', 'mine.flac'].join(String.fromCharCode(92))
  const nexts = []
  // Right after B-Side's /INSERT, the person opens their own file.
  const call = async (cmd, args) => {
    const out = await aimp.call(cmd, args)
    if (cmd === 'insertFile') Object.assign(aimp.s, { list: [mine], idx: 0, state: 'playing' })
    if (cmd === 'next') nexts.push(aimp.s.list[aimp.s.idx])
    return out
  }
  const playback = createPlayback({ call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await assert.rejects(playback.playAlbum({ albumId: 'l1', trackId: 't3' }), { code: 'aimp_error' })
  assert.deepEqual(nexts, [], 'no Next sent into their playlist')
  assert.deepEqual(aimp.s.list, [mine])
  assert.equal(aimp.s.mute, false, 'unmuted again')
})

test('B-Side’s own link without tags yet counts as its own; a switch after the last Next is refused', async () => {
  const dir = await tempDir()
  const album = cloudAlbum(4)
  // Links report nothing (no name, no number) until they play a moment: the steps go on.
  const quiet = fakeAimp()
  const p1 = createPlayback({ call: quiet.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await p1.playAlbum({ albumId: 'l1', trackId: 't3' })
  assert.match(playing(quiet), /03_T3/)
  // The person opens their own file right after the last Next: refused, no seek or pause to it.
  const aimp = fakeAimp({ numberOf: numberIn })
  const mine = ['C:', 'Music', 'mine.flac'].join(String.fromCharCode(92))
  let nexts = 0
  const sent = []
  const call = async (cmd, args) => {
    const out = await aimp.call(cmd, args)
    if (cmd === 'next' && ++nexts === 2) Object.assign(aimp.s, { list: [mine], idx: 0, state: 'playing' })
    if (cmd === 'seek' || cmd === 'pause') sent.push(cmd)
    return out
  }
  const p2 = createPlayback({ call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await assert.rejects(p2.playAlbum({ albumId: 'l1', trackId: 't2' }), { code: 'aimp_error' })
  assert.deepEqual(sent, [])
  assert.deepEqual(aimp.s.list, [mine])  // Someone else's web stream with tags that match none of B-Side's links gets no Next.
  const radio = (u) => u.includes('radio.example')
  const other = fakeAimp({ numberOf: (u) => (radio(u) ? 9 : numberIn(u)), albumOf: (u) => (radio(u) ? 'Elsewhere' : '') })
  let n3 = 0
  const call3 = async (cmd, args) => {
    const out = await other.call(cmd, args)
    if (cmd === 'next' && ++n3 === 2) Object.assign(other.s, { list: ['https://radio.example/live.flac'], idx: 0, state: 'playing' })
    return out
  }
  const p3 = createPlayback({ call: call3, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await assert.rejects(p3.playAlbum({ albumId: 'l1', trackId: 't3' }), { code: 'aimp_error' })
  assert.equal(n3, 2, 'no third Next into the stream')
  // A stream with no name and no number but an album and length that match nothing, right after the
  // last Next: not counted as arriving.
  const other4 = fakeAimp({ numberOf: (u) => (radio(u) ? 0 : numberIn(u)), albumOf: (u) => (radio(u) ? 'Elsewhere' : ''), msOf: (u) => (radio(u) ? 99000 : 0) })
  let n4 = 0
  const call4 = async (cmd, args) => {
    const out = await other4.call(cmd, args)
    if (cmd === 'next' && ++n4 === 3) Object.assign(other4.s, { list: ['https://radio.example/live.flac'], idx: 0, state: 'playing' })
    return out
  }
  const p4 = createPlayback({ call: call4, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await assert.rejects(p4.playAlbum({ albumId: 'l1', trackId: 't3' }), { code: 'aimp_error' })
})

test('a refused "add to the end" leaves nothing behind for a later look', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(3)
  let clock = 1e6
  let switchAway = false
  let saved = null
  const mine = ['C:', 'Music', 'mine.flac'].join(String.fromCharCode(92))
  const cloudEntry = async (p) => {
    if (switchAway) {
      saved = { ...aimp.s, list: [...aimp.s.list] }
      Object.assign(aimp.s, { list: [mine], idx: 0 })
    }
    return link(p)
  }
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry, dir, sleep: noSleep, now: () => clock, later: () => {} })
  await playback.playAlbum({ albumId: 'l1', trackId: 't1' })
  switchAway = true
  await assert.rejects(playback.enqueue({ trackIds: ['t3'], mode: 'end' }), { code: 'aimp_error' })
  // Back to B-Side's queue: a look adds nothing that was refused.
  switchAway = false
  Object.assign(aimp.s, { list: saved.list, idx: saved.idx })
  const before = aimp.s.list.length
  clock += 10000
  await playback.tick()
  assert.equal(aimp.s.list.length, before)
})

test('Disconnect forgets the cloud play queue (its ids and album names)', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(2)
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} })
  await playback.playAlbum({ albumId: 'l1' })
  assert.ok((await readdir(dir)).includes('cloud-queue.json'))
  await playback.forgetCloud()
  assert.equal((await readdir(dir)).includes('cloud-queue.json'), false)
  assert.equal(playback.cloudGuess({ trackNumber: 1 }), null)
  // Disconnect while a play is under way: the play cannot write the queue back after it.
  const playing = playback.playAlbum({ albumId: 'l1' })
  const forgot = playback.forgetCloud()
  await Promise.all([playing, forgot])
  assert.equal((await readdir(dir)).includes('cloud-queue.json'), false)
})

test('links that would expire during a long pause are replaced, and AIMP stays paused where it was', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(4)
  let clock = 1e6
  const playback = createPlayback({ call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, now: () => clock, later: () => {} })
  await playback.playAlbum({ albumId: 'l1', trackId: 't2' })
  aimp.s.positionMs = 61000
  aimp.s.state = 'paused'
  clock += LINK_REFRESH_MS - 60000
  await playback.tick()
  assert.equal(aimp.s.opened.length, 1, 'fresh enough: nothing changes')
  clock += 2 * 60000
  await playback.tick()
  assert.equal(aimp.s.opened.length, 2, 'the queue again, with new links')
  assert.match(playing(aimp), /02_T2/)
  assert.equal(aimp.s.positionMs, 61000)
  assert.equal(aimp.s.state, 'paused')
  assert.equal(aimp.s.mute, false)
})

test('cloud lists a previous worker left are removed at start; other files stay', async () => {
  const dir = await tempDir()
  await writeFile(join(dir, `${CLOUD_PREFIX}1-a.m3u8`), 'x')
  await writeFile(join(dir, 'B-Side-2-b.m3u8'), 'x')
  await cleanCloudLists(dir)
  assert.deepEqual(await readdir(dir), ['B-Side-2-b.m3u8'])
})

// ---------------------------------------------------------------- no token leaves the worker

test('redact() hides tokens, JWTs, query strings and long opaque strings', () => {
  const out = redact(`Bearer ${SECRETS.access1} https://x.example/f?tempauth=${SECRETS.tempauth} refresh_token=${SECRETS.refresh1} eyJhbGciOiJ.eyJzdWIiOiJ.c2ln ${'A'.repeat(64)} C:\\Music\\a.flac`)
  assert.deepEqual(leaks(out), [])
  assert.doesNotMatch(out, /eyJ|AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/)
  assert.match(out, /C:\\Music\\a\.flac/, 'paths stay readable')
})

test('the whole flow through the worker: no token in logs, storage, answers or files', async () => {
  const dir = await tempDir()
  const ms = fakeMicrosoft({ approveAfter: 1 })
  const storage = memoryStore()
  const secrets = memoryStore()
  const settings = { get: async () => '' }
  const logs = []
  const handlers = new Map()
  const orca = {
    log: (m) => logs.push(m),
    panels: { handle: (name, fn) => handlers.set(name, fn) },
    storage,
    secrets,
    settings,
    host: { has: (m) => m === 'secrets.protection', call: async () => ({ status: 'os-keyring' }) }
  }
  const aimp = fakeAimp({ named: true })
  const helper = { request: (cmd, args) => (cmd === 'musicFolder' ? Promise.resolve(null) : cmd === 'thumb' ? Promise.resolve(JPEG.toString('base64')) : aimp.call(cmd, args)), close() {} }
  const od = createOneDrive({ secrets, storage, protection: async () => 'os-keyring', clientId: CLIENT, fetch: ms.fetch, sleep: noSleep, dir: join(dir, 'cloud'), log: (m) => orca.log(redact(m)) })
  const library = createLibrary({ helper, settings, cacheDir: join(dir, 'cache'), cloud: od.cloud, log: (m) => orca.log(redact(m)) })
  activate(orca, { aimp: helper, onedrive: od, dropbox: null, queueDir: join(dir, 'queue'), agent: false, handlers: { library, playback: { dir: join(dir, 'queue'), sleep: noSleep } } })
  const ask = async (name, input) => handlers.get(name)(input)
  const answers = []
  const keep = async (p) => {
    const r = await p
    answers.push(r)
    return r
  }

  await keep(ask('onedrive.status', {}))
  const started = await keep(ask('onedrive.connect', {}))
  assert.equal(started.state, 'pending')
  assert.equal(started.code.userCode, 'ABCD-EFGH')
  await od.auth.settled()
  await keep(ask('onedrive.browse', {}))
  await keep(ask('onedrive.setFolders', { ids: ['H!s1'] }))
  await od.cloud.sync()
  await keep(ask('library.status', {}))
  const { albums } = await keep(ask('library.albums', {}))
  await keep(ask('library.image', { id: albums[0].cover }))
  const { tracks } = await keep(ask('library.album', { id: albums[0].id }))
  // Plays through a download link (no My Clouds yet): the link holds a credential.
  await keep(ask('player.playAlbum', { albumId: albums[0].id, trackId: tracks[0].id }))
  const playing = await keep(ask('player.state', {}))
  assert.equal(playing.track.trackId, tracks[0].id, 'B-Side knows the playing link is this track')
  assert.equal(playing.track.title, 'Bye Bye Bye', 'the title comes from the library, never from the link')
  const lyrics = await keep(ask('player.lyrics', {}))
  assert.equal(lyrics.source, 'lrc')
  assert.equal(lyrics.lines[1].text, 'Bye bye bye')
  const artist = await keep(ask('player.artist', {}))
  assert.match(artist.dataUrl ?? '', /^data:image\/jpeg/)
  // Errors too: a bad id, then a revoked grant while syncing.
  await keep(ask('onedrive.browse', { id: 'no such/id' }))
  await keep(ask('onedrive.sync', {}))
  await keep(ask('onedrive.disconnect', {}))

  const everything = [logs.join('\n'), JSON.stringify(answers), JSON.stringify([...storage.data]), JSON.stringify([...secrets.data])]
  for (const f of await readdir(dir, { recursive: true, withFileTypes: true })) {
    if (f.isFile()) everything.push(await readFile(join(f.parentPath ?? f.path, f.name), 'latin1'))
  }
  assert.deepEqual(leaks(everything.join('\n')), [], 'a token leaked')
  // The download link reached AIMP (in memory, as the test's fake keeps it) and nothing else.
  assert.ok(aimp.s.lists.some((l) => l.includes(SECRETS.tempauth)))
})

test('disconnecting during a sync writes nothing back', async () => {
  const ms = fakeMicrosoft()
  let release
  const gate = new Promise((r) => (release = r))
  const slow = { fetch: async (url, init) => (url.includes('/delta') ? gate.then(() => ms.fetch(url, init)) : ms.fetch(url, init)), calls: ms.calls, state: ms.state }
  const { od, dir } = await connected({ ms: slow })
  await od.handlers['onedrive.setFolders']({ ids: ['H!s1'] })
  const syncing = od.cloud.sync()
  await new Promise((r) => setImmediate(r))
  const out = od.handlers['onedrive.disconnect']()
  release()
  await Promise.all([syncing, out])
  assert.deepEqual(await readdir(dir), [], 'no index.json written after the disconnect')
  assert.equal(od.cloud.records().length, 0)
  assert.equal(od.cloud.status().error, null)
})

test('a sign-in wait survives Orca stopping the idle worker: the next one picks it up', async () => {
  const ms = fakeMicrosoft({ approveAfter: 0 })
  const { vault, secrets } = await sealedStore()
  // The first worker never gets past its first wait: Orca stopped it.
  const first = createAuth({ secrets, vault, clientId: CLIENT, fetch: ms.fetch, sleep: () => new Promise(() => {}) })
  const shown = await first.start()
  assert.deepEqual(leaks(JSON.stringify([...secrets.data])), [], 'the waiting device code is sealed')
  // A new worker, same secrets: it resumes the wait and completes it.
  const second = createAuth({ secrets, vault, clientId: CLIENT, fetch: ms.fetch, sleep: noSleep })
  const st = await second.status()
  assert.equal(st.state, 'pending')
  assert.equal(st.code.userCode, shown.userCode)
  await second.settled()
  assert.deepEqual(await second.status(), { state: 'signed-in' })
  assert.deepEqual([...secrets.data.keys()], [SECRET_KEY], 'the stored wait is gone')
  first.cancel()
})

test('untagged album folders named "YYYY - Album" give the year and the album name', async () => {
  const { buildModel } = await import('../src/library/model.mjs')
  const root = `${VIRTUAL_ROOT}F!1\\`
  const m = buildModel([{ path: `${root}Armando\\_NSYNC\\2000 - No Strings Attached\\02 It's Gonna Be Me.flac`, size: 1, mtime: 1, attrs: 0, kind: 'audio', root, cloud: true }])
  assert.deepEqual(m.albums.map((a) => [a.artist, a.title, a.year]), [['_NSYNC', 'No Strings Attached', 2000]])
  const n = buildModel([{ path: `${root}X\\Live 1999\\01 a.flac`, size: 1, mtime: 1, attrs: 0, kind: 'audio', root, cloud: true }])
  assert.deepEqual(n.albums.map((a) => [a.title, a.year]), [['Live 1999', null]], 'only a leading year counts')
})

test('a worker Orca restarted still knows which cloud track AIMP plays (no file name)', async () => {
  const dir = await tempDir()
  const aimp = fakeAimp({ numberOf: numberIn })
  const album = cloudAlbum(3)
  const opts = { call: aimp.call, resolveTracks: async () => album, albumTracks: async () => album, cloudEntry: async (p) => link(p), dir, sleep: noSleep, later: () => {} }
  await createPlayback(opts).playAlbum({ albumId: 'l1', trackId: 't2' })
  const text = aimp.s.lists[0]
  assert.match(text, /#EXTINF:240,A - T2\n/, 'AIMP shows the title and length of a link from the list')
  const saved = await readFile(join(dir, 'cloud-queue.json'), 'utf8')
  assert.doesNotMatch(saved, /https?:/, 'no address is kept')
  const next = createPlayback(opts)
  await next.restored
  assert.equal(next.cloudGuess({ trackNumber: 3 }), 't3')
  assert.equal(next.cloudGuess({ trackNumber: 1 }), 't1', 'the tracks before the chosen one are in the list too')
  assert.equal(next.cloudGuess({ trackNumber: 4 }), null, 'not in the list')
  assert.equal(next.cloudGuess({}), null)
})

test('a collection both in a library folder and connected through OneDrive is listed once', async () => {
  const { oneCopy } = await import('../src/library/index.mjs')
  const RECALL = 0x400000 // FILE_ATTRIBUTE_RECALL_ON_DATA_ACCESS: only in the cloud
  const B = String.fromCharCode(92)
  const at = (...p) => p.join(B)
  const drive = 'C:/Users/me/OneDrive'.replaceAll('/', B)
  const pc = at(drive, 'Música', 'Hi-Fi')
  const vroot = `${VIRTUAL_ROOT}ABCD1234!s1` + B
  const local = (rel, attrs = 0, kind = 'audio') => ({ path: at(pc, rel), kind, attrs, root: pc })
  const remote = (rel, kind = 'audio') => ({ path: vroot + rel, kind, cloud: true, attrs: 0, root: vroot })
  const files = [
    local(at('A', 'On PC', '01 x.flac')), local(at('A', 'On PC', '02 y.flac')),
    local(at('A', 'In cloud', '01 z.flac'), RECALL), local(at('A', 'In cloud', 'cover.jpg'), RECALL, 'image'),
    local(at('A', 'Half synced', '01 h.flac')),
    local(at('A', 'artist.jpg'), 0, 'image'), local(at('B', 'Only here', '01 w.flac'))
  ]
  const cloud = [
    remote(at('A', 'On PC', '01 x.flac')), remote(at('A', 'On PC', '02 y.flac')),
    remote(at('A', 'In cloud', '01 z.flac')), remote(at('A', 'In cloud', 'cover.jpg'), 'image'),
    remote(at('A', 'Half synced', '01 h.flac')), remote(at('A', 'Half synced', '02 i.flac')),
    remote(at('A', 'artist.jpg'), 'image'), remote(at('C', 'Only there', '01 v.flac'))
  ]
  const folders = [{ id: 'ABCD1234!s1', root: vroot, names: ['Música', 'Hi-Fi'] }]
  const drives = [{ root: drive, cid: 'abcd1234' }]
  const names = (out) => out.map((r) => `${r.cloud ? 'cloud' : 'pc'} ${r.path.split(B).slice(-2).join('/')}`).sort()
  assert.deepEqual(names(oneCopy(files, cloud, folders, drives)), [
    'cloud A/artist.jpg', 'cloud Half synced/01 h.flac', 'cloud Half synced/02 i.flac', 'cloud In cloud/01 z.flac', 'cloud In cloud/cover.jpg',
    'cloud Only there/01 v.flac', 'pc Half synced/01 h.flac', 'pc On PC/01 x.flac', 'pc On PC/02 y.flac', 'pc Only here/01 w.flac'
  ], 'a folder whose tracks differ between the PC and OneDrive keeps both sides: no track is hidden')
  const both = files.length + cloud.length
  assert.equal(oneCopy(files, cloud, folders, []).length, both, 'no personal OneDrive on this PC: nothing to merge')
  assert.equal(oneCopy(files, cloud, folders, [{ root: drive, cid: 'ffff0000' }]).length, both, "another account's OneDrive: both stay")
  assert.equal(oneCopy(files, cloud, [{ ...folders[0], names: ['Other'] }], drives).length, both, 'another folder: both stay')
})
