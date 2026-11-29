// Dropbox (src/cloud/dropbox.mjs): the PKCE sign-in through 127.0.0.1, the sealed grant, the read-only
// drive under the shared cloud library, and several clouds as one (src/cloud/clouds.mjs).
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { after, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { combineClouds } from '../src/cloud/clouds.mjs'
import { APP_KEY, createDropbox, DROPBOX_ROOT, SECRET_KEY } from '../src/cloud/dropbox.mjs'
import { isVirtualPath, VIRTUAL_ROOT } from '../src/cloud/library.mjs'

const SCRATCH = fileURLToPath(new URL('../scratch/', import.meta.url))
const dirs = []
async function tempDir() {
  await mkdir(SCRATCH, { recursive: true })
  const d = await mkdtemp(join(SCRATCH, 'tmp-dbx-'))
  dirs.push(d)
  return d
}
after(async () => {
  for (const d of dirs) await rm(d, { recursive: true, force: true })
})

const B = String.fromCharCode(92)
const SECRETS = { access: 'sl.ACCESS-secret-' + 'a'.repeat(40), refresh: 'REFRESH-secret-' + 'r'.repeat(40), link: 'https://uc123.dl.dropboxusercontent.com/cd/0/get/LINK-secret' }
const json = (status, body) => ({ status, ok: status >= 200 && status < 300, headers: { get: () => null }, json: async () => body, body: null, arrayBuffer: async () => new ArrayBuffer(0) })

// A Dropbox with /B-Side demo/Halcyon Tapedeck/Chrome Coastline/{01 Golden Hour Static.flac, cover.jpg}.
const ENTRIES = [
  { '.tag': 'folder', id: 'id:FOLDER1', name: 'B-Side demo', path_lower: '/b-side demo' },
  { '.tag': 'folder', id: 'id:ART1', name: 'Halcyon Tapedeck', path_lower: '/b-side demo/halcyon tapedeck' },
  { '.tag': 'folder', id: 'id:ALB1', name: 'Chrome Coastline', path_lower: '/b-side demo/halcyon tapedeck/chrome coastline' },
  { '.tag': 'file', id: 'id:TRK1', name: '01 Golden Hour Static.flac', path_lower: '/b-side demo/halcyon tapedeck/chrome coastline/01 golden hour static.flac', size: 1000, server_modified: '2026-11-29T10:00:00Z' },
  { '.tag': 'file', id: 'id:COV1', name: 'cover.jpg', path_lower: '/b-side demo/halcyon tapedeck/chrome coastline/cover.jpg', size: 10, server_modified: '2026-11-29T10:00:00Z' }
]

function fakeDropbox() {
  const calls = []
  const byId = new Map(ENTRIES.map((e) => [e.id, e]))
  const byPath = new Map(ENTRIES.map((e) => [e.path_lower, e]))
  const fetch = async (url, init = {}) => {
    calls.push({ url, init })
    if (url === 'https://api.dropboxapi.com/oauth2/token') {
      const f = new URLSearchParams(init.body)
      assert.equal(f.get('client_id'), APP_KEY)
      assert.equal(f.get('client_secret'), null, 'no secret: PKCE')
      if (f.get('grant_type') === 'authorization_code') {
        assert.equal(f.get('code'), 'THE-CODE')
        assert.ok(f.get('code_verifier')?.length >= 43)
        assert.equal(f.get('redirect_uri'), 'http://127.0.0.1:47731/dropbox')
        return json(200, { access_token: SECRETS.access, refresh_token: SECRETS.refresh, expires_in: 14400 })
      }
      if (f.get('grant_type') === 'refresh_token') return json(200, { access_token: SECRETS.access, expires_in: 14400 })
      return json(400, { error: 'invalid_grant' })
    }
    if (url.startsWith('https://api.dropboxapi.com/2/')) {
      assert.equal(init.headers?.authorization, `Bearer ${SECRETS.access}`)
      const endpoint = url.slice('https://api.dropboxapi.com/2/'.length)
      const body = JSON.parse(init.body ?? 'null')
      const at = (path) => (path.startsWith('id:') ? byId.get(path) : byPath.get(path))
      if (endpoint === 'auth/token/revoke') return json(200, null)
      if (endpoint === 'users/get_current_account') return json(200, { account_id: 'dbid:ACCOUNT' })
      if (endpoint === 'files/get_metadata') return at(body.path) ? json(200, at(body.path)) : json(409, { error_summary: 'path/not_found/..' })
      if (endpoint === 'files/get_temporary_link') return json(200, { link: SECRETS.link, metadata: at(body.path) })
      if (endpoint === 'files/list_folder') {
        const base = body.path ? at(body.path).path_lower : ''
        const inside = ENTRIES.filter((e) => e.path_lower.startsWith(base + '/') && (body.recursive || !e.path_lower.slice(base.length + 1).includes('/')))
        // Two pages, to follow the cursor.
        return json(200, { entries: inside.slice(0, 2), cursor: 'C1:' + base + ':' + body.recursive, has_more: inside.length > 2 })
      }
      if (endpoint === 'files/list_folder/continue') {
        const [, base, rec] = body.cursor.split(':')
        const inside = ENTRIES.filter((e) => e.path_lower.startsWith(base + '/') && (rec === 'true' || !e.path_lower.slice(base.length + 1).includes('/')))
        return json(200, { entries: inside.slice(2), cursor: 'C2', has_more: false })
      }
      return json(400, { error_summary: 'unknown' })
    }
    if (url === SECRETS.link) return json(200, {})
    throw new Error('unexpected ' + url)
  }
  return { fetch, calls }
}

function memory() {
  const m = new Map()
  return { m, get: async (k) => m.get(k) ?? null, set: async (k, v) => void m.set(k, v), delete: async (k) => void m.delete(k) }
}

// The loopback page, without a real port: start() hands the request handler here.
function fakeListen() {
  const l = { onRequest: null, closed: false }
  l.listen = async (port, onRequest) => {
    assert.equal(port, 47731)
    l.onRequest = onRequest
    return { close: async () => void (l.closed = true) }
  }
  l.visit = (path) => {
    const res = { status: 0, body: '', writeHead(s) { this.status = s; return this }, end(b) { this.body = String(b ?? ''); return this } }
    l.onRequest({ url: path }, res)
    return res
  }
  return l
}

async function setup() {
  const dir = await tempDir()
  const dbx = fakeDropbox()
  const secrets = memory()
  const storage = memory()
  const listen = fakeListen()
  const logs = []
  const dropbox = createDropbox({ secrets, storage, fetch: dbx.fetch, dir: join(dir, 'cloud-dropbox'), log: (m) => logs.push(m), listen: listen.listen, sleep: async () => {} })
  return { dropbox, dbx, secrets, storage, listen, logs, dir }
}

test('sign-in: PKCE in the browser, back on 127.0.0.1 with the state, the grant sealed in secrets', async () => {
  const { dropbox, secrets, listen, dbx } = await setup()
  const h = dropbox.handlers
  assert.equal((await h['dropbox.status']()).state, 'signed-out')
  const pending = await h['dropbox.connect']()
  assert.equal(pending.state, 'pending')
  const u = new URL(pending.authorizeUrl)
  assert.equal(u.origin + u.pathname, 'https://www.dropbox.com/oauth2/authorize')
  assert.equal(u.searchParams.get('client_id'), APP_KEY)
  assert.equal(u.searchParams.get('code_challenge_method'), 'S256')
  assert.equal(u.searchParams.get('token_access_type'), 'offline')
  assert.equal(u.searchParams.get('redirect_uri'), 'http://127.0.0.1:47731/dropbox')
  const state = u.searchParams.get('state')
  assert.ok(state.length >= 20)
  // Anything but Dropbox's answer to this sign-in is refused.
  assert.equal(listen.visit('/dropbox?code=THE-CODE&state=wrong').status, 404)
  assert.equal(listen.visit('/favicon.ico').status, 404)
  const back = listen.visit(`/dropbox?code=THE-CODE&state=${state}`)
  assert.equal(back.status, 200)
  assert.match(back.body, /finishing the Dropbox sign-in/)
  await dropbox.auth.settled()
  assert.equal(listen.closed, true, 'the page is closed once used')
  assert.equal((await h['dropbox.status']()).state, 'signed-in')
  const sealed = secrets.m.get(SECRET_KEY)
  assert.ok(sealed && !sealed.includes(SECRETS.refresh), 'the grant is sealed, never stored in clear')
  assert.equal(await dropbox.auth.token(), SECRETS.access)
  // Disconnect: Dropbox is told, the secret goes.
  await h['dropbox.disconnect']()
  assert.ok(dbx.calls.some((c) => c.url.endsWith('/auth/token/revoke')))
  assert.equal(secrets.m.has(SECRET_KEY), false)
  assert.equal((await h['dropbox.status']()).state, 'signed-out')
})

test('a declined sign-in says so; the code challenge is the verifier hashed', async () => {
  const { dropbox, listen, dbx } = await setup()
  const { authorizeUrl } = await dropbox.handlers['dropbox.connect']()
  const u = new URL(authorizeUrl)
  listen.visit(`/dropbox?error=access_denied&state=${u.searchParams.get('state')}`)
  await dropbox.auth.settled()
  const st = await dropbox.handlers['dropbox.status']()
  assert.deepEqual([st.state, st.error], ['signed-out', 'declined'])
  assert.ok(!dbx.calls.some((c) => c.url.includes('oauth2/token')), 'nothing traded')
  // A second sign-in: the challenge is S256 of the verifier sent with the code.
  const again = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl)
  listen.visit(`/dropbox?code=THE-CODE&state=${again.searchParams.get('state')}`)
  await dropbox.auth.settled()
  const sent = new URLSearchParams(dbx.calls.find((c) => c.url.includes('oauth2/token')).init.body)
  assert.equal(createHash('sha256').update(sent.get('code_verifier')).digest('base64url'), again.searchParams.get('code_challenge'))
})

test('folders: browse, choose, list in pages; tracks under \\\\b-side-dropbox\\, played by temporary link', async () => {
  const { dropbox, listen, storage, logs } = await setup()
  const h = dropbox.handlers
  const s = new URL((await h['dropbox.connect']()).authorizeUrl).searchParams.get('state')
  listen.visit(`/dropbox?code=THE-CODE&state=${s}`)
  await dropbox.auth.settled()
  const root = await h['dropbox.browse']({})
  assert.deepEqual(root.folders.map((f) => [f.id, f.name, f.children > 0]), [['FOLDER1', 'B-Side demo', true]])
  assert.equal(root.folder.id, null, 'the root')
  const inside = await h['dropbox.browse']({ id: 'FOLDER1' })
  assert.deepEqual(inside.folders.map((f) => f.name), ['Halcyon Tapedeck'])
  assert.equal(inside.folder.parentId, null, 'a folder at the top goes Up to the root')
  await h['dropbox.setFolders']({ ids: ['FOLDER1'] })
  await dropbox.cloud.idle()
  assert.deepEqual(storage.m.get('dropbox'), { folders: [{ id: 'FOLDER1', name: 'B-Side demo' }] })
  const recs = dropbox.cloud.records()
  const track = recs.find((r) => r.kind === 'audio')
  assert.equal(track.path, DROPBOX_ROOT + ['FOLDER1', 'Halcyon Tapedeck', 'Chrome Coastline', '01 Golden Hour Static.flac'].join(B))
  assert.ok(isVirtualPath(track.path))
  assert.equal(recs.filter((r) => r.kind === 'image').length, 1)
  assert.deepEqual((await h['dropbox.status']()).folders, [{ id: 'FOLDER1', name: 'B-Side demo', tracks: 1 }])
  assert.equal(dropbox.cloud.owns(track.path), true)
  assert.equal(dropbox.cloud.owns(VIRTUAL_ROOT + 'X' + B + 'a.flac'), false, "OneDrive's paths are not Dropbox's")
  const entry = await dropbox.cloud.playEntry(track.path)
  assert.deepEqual(entry, { kind: 'url', entry: SECRETS.link })
  assert.equal(dropbox.cloud.pathOf(SECRETS.link), track.path, 'what AIMP plays is found again')
  const everything = JSON.stringify([await h['dropbox.status'](), root, inside, logs])
  assert.ok(!everything.includes(SECRETS.access) && !everything.includes(SECRETS.refresh) && !everything.includes('LINK-secret'), 'no token or link reaches the panel or the log')
})

test('several clouds as one: records together, each path to its own cloud', async () => {
  const mk = (name, root) => ({
    owns: (p) => p.toLowerCase().startsWith(root),
    records: () => [{ path: root + 'F' + B + name + '.flac' }],
    folderPaths: () => [],
    folderRoots: () => [{ id: 'F', name, root: root + 'F' + B }],
    thumbDir: name + '-thumbs',
    status: () => ({ folders: [{ id: 'F', name, tracks: 1 }], syncing: name === 'b', readingTags: false, progress: null, syncedAt: 5, error: null }),
    ensureLoaded: async () => {},
    touch: async () => {},
    localCopy: async () => name + '.jpg',
    lyricsCopy: async () => null,
    playEntry: async () => ({ kind: 'url', entry: name }),
    pathOf: (f) => (f === name + '-url' ? root + 'F' + B + name + '.flac' : null)
  })
  assert.equal(combineClouds([null, null]), null)
  const one = mk('a', VIRTUAL_ROOT)
  assert.equal(combineClouds([one, null]), one, 'one cloud stays itself')
  const both = combineClouds([mk('a', VIRTUAL_ROOT), mk('b', DROPBOX_ROOT)])
  assert.equal(both.records().length, 2)
  assert.deepEqual(both.folderRoots().map((f) => f.name), ['a', 'b'])
  assert.equal(both.status().syncing, true)
  assert.equal(both.status().folders.length, 2)
  assert.equal(await both.localCopy(DROPBOX_ROOT + 'F' + B + 'c.jpg'), 'b.jpg')
  assert.deepEqual(await both.playEntry(VIRTUAL_ROOT + 'F' + B + 'a.flac'), { kind: 'url', entry: 'a' })
  assert.equal(both.thumbDirFor(DROPBOX_ROOT + 'F' + B + 'c.jpg'), 'b-thumbs')
  assert.equal(both.pathOf('b-url'), DROPBOX_ROOT + 'F' + B + 'b.flac')
  assert.throws(() => both.playEntry('C:' + B + 'x.flac'), { code: 'not_found' })
})

test('review fixes: odd requests, revoking after a restart, another account, only our virtual roots', async () => {
  const { dropbox, listen, secrets, dbx, dir } = await setup()
  const s1 = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
  // A request the URL parser refuses is answered 404, the sign-in keeps waiting.
  assert.equal(listen.visit('http://[').status, 404)
  listen.visit(`/dropbox?code=THE-CODE&state=${s1}`)
  await dropbox.auth.settled()
  assert.equal((await dropbox.handlers['dropbox.status']()).state, 'signed-in')
  // A new worker (Orca restarted it): no access token in memory, the grant only in secrets.
  const again = createDropbox({ secrets, storage: memory(), fetch: dbx.fetch, dir: join(dir, 'cloud-dropbox'), listen: fakeListen().listen, sleep: async () => {} })
  const before = dbx.calls.length
  await again.handlers['dropbox.disconnect']()
  const after = dbx.calls.slice(before).map((c) => c.url)
  assert.ok(after.some((u) => u.endsWith('/oauth2/token')), 'renewed to have a token')
  assert.ok(after.some((u) => u.endsWith('/auth/token/revoke')), 'and told Dropbox to drop the grant')
  assert.equal(secrets.m.has(SECRET_KEY), false)
  // Only B-Side's own roots are virtual: a share named like them is a real path.
  assert.equal(isVirtualPath(DROPBOX_ROOT + 'x'), true)
  assert.equal(isVirtualPath(B + B + 'b-side-nas' + B + 'music' + B + 'a.flac'), false)
})

test('the drive asks for the account again after another sign-in', async () => {
  const { dropbox, listen, dbx } = await setup()
  const sign = async () => {
    const st = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
    listen.visit(`/dropbox?code=THE-CODE&state=${st}`)
    await dropbox.auth.settled()
  }
  await sign()
  await dropbox.drive.rootId()
  await dropbox.handlers['dropbox.disconnect']()
  await sign()
  await dropbox.drive.rootId()
  assert.equal(dbx.calls.filter((c) => c.url.endsWith('/users/get_current_account')).length, 2)
})

test('races: a disconnect never erases a sign-in made meanwhile; an old account answer is not cached', async () => {
  const dir = await tempDir()
  const dbx = fakeDropbox()
  const gates = {}
  const gate = (name) => {
    let open
    gates[name] = new Promise((r) => (open = r))
    return open
  }
  const releaseRevoke = gate('revoke')
  const releaseAccount = gate('account')
  let holdAccount = false
  const fetch = async (url, init) => {
    if (url.endsWith('/auth/token/revoke')) await gates.revoke
    if (url.endsWith('/users/get_current_account') && holdAccount) await gates.account
    return dbx.fetch(url, init)
  }
  const secrets = memory()
  const listen = fakeListen()
  const dropbox = createDropbox({ secrets, storage: memory(), fetch, dir: join(dir, 'cloud-dropbox'), listen: listen.listen, sleep: async () => {} })
  const sign = async () => {
    const st = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
    listen.visit(`/dropbox?code=THE-CODE&state=${st}`)
    await dropbox.auth.settled()
  }
  await sign()
  const leaving = dropbox.handlers['dropbox.disconnect']() // waits on Dropbox's revoke
  await new Promise((r) => setTimeout(r, 10))
  const connecting = dropbox.handlers['dropbox.connect']() // the person connects again meanwhile: it waits
  releaseRevoke()
  await leaving
  const st = new URL((await connecting).authorizeUrl).searchParams.get('state')
  listen.visit(`/dropbox?code=THE-CODE&state=${st}`)
  await dropbox.auth.settled()
  assert.equal(secrets.m.has(SECRET_KEY), true, 'the new grant stays')
  assert.equal((await dropbox.auth.status()).state, 'signed-in')
  // The account's root belongs to the grant it was asked with: asked during a new sign-in (still
  // with the old grant), it is asked again once the new grant is in.
  const count0 = dbx.calls.filter((c) => c.url.endsWith('/users/get_current_account')).length
  const again = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
  await dropbox.drive.rootId()
  listen.visit(`/dropbox?code=THE-CODE&state=${again}`)
  await dropbox.auth.settled()
  await dropbox.drive.rootId()
  assert.equal(dbx.calls.filter((c) => c.url.endsWith('/users/get_current_account')).length, count0 + 2)
  // An account lookup that started before forget() does not fill the cache after it.
  holdAccount = true
  const asking = dropbox.drive.rootId()
  dropbox.drive.forget()
  releaseAccount()
  await asking
  holdAccount = false
  const count = () => dbx.calls.filter((c) => c.url.endsWith('/users/get_current_account')).length
  const before = count()
  await dropbox.drive.rootId()
  assert.equal(count(), before + 1, 'asked again')
})

test('races: an older sign-in whose grant is still being written never replaces or deletes a newer one', async () => {
  const { createVault } = await import('../src/cloud/vault.mjs')
  const dir = await tempDir()
  const dbx = fakeDropbox()
  let n = 0
  const fetch = async (url, init) => {
    const res = await dbx.fetch(url, init)
    if (url.endsWith('/oauth2/token') && new URLSearchParams(init.body).get('grant_type') === 'authorization_code') {
      const body = await res.json()
      return json(200, { ...body, refresh_token: `GRANT-${++n}-` + 'g'.repeat(40) })
    }
    return res
  }
  const store = memory()
  let releaseFirst
  const firstWrite = new Promise((r) => (releaseFirst = r))
  let writes = 0
  const secrets = { ...store, set: async (k, v) => (++writes === 1 ? firstWrite.then(() => store.set(k, v)) : store.set(k, v)) }
  const listen = fakeListen()
  const dropbox = createDropbox({ secrets, storage: memory(), fetch, dir: join(dir, 'cloud-dropbox'), listen: listen.listen, sleep: async () => {} })
  const begin = async () => new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
  const s1 = await begin()
  listen.visit(`/dropbox?code=THE-CODE&state=${s1}`) // its grant write hangs
  await new Promise((r) => setTimeout(r, 10))
  // Cancel and a new sign-in, pressed while that write hangs: they wait for it, in order.
  const cancelling = dropbox.handlers['dropbox.cancel']()
  const second = begin()
  await new Promise((r) => setTimeout(r, 10))
  releaseFirst()
  await cancelling
  const s2 = await second
  listen.visit(`/dropbox?code=THE-CODE&state=${s2}`)
  await dropbox.auth.settled()
  await new Promise((r) => setTimeout(r, 20))
  const kept = await createVault({ keyFile: join(dir, 'dropbox.key') }).open(store.m.get(SECRET_KEY))
  assert.match(kept, /^GRANT-2-/, 'the newer grant is the one kept')
  assert.equal((await dropbox.auth.status()).state, 'signed-in')
})

test('races: a renewal with the old grant never replaces or forgets a grant kept meanwhile', async () => {
  const { createVault } = await import('../src/cloud/vault.mjs')
  const dir = await tempDir()
  const dbx = fakeDropbox()
  let releaseRenewal
  const renewalGate = new Promise((r) => (releaseRenewal = r))
  let n = 0
  const fetch = async (url, init) => {
    const kind = url.endsWith('/oauth2/token') ? new URLSearchParams(init.body).get('grant_type') : null
    if (kind === 'refresh_token') {
      await renewalGate
      return json(400, { error: 'invalid_grant' }) // the old grant is dead by now
    }
    const res = await dbx.fetch(url, init)
    if (kind === 'authorization_code') return json(200, { ...(await res.json()), refresh_token: `GRANT-${++n}-` + 'g'.repeat(40), expires_in: 1 })
    return res
  }
  const secrets = memory()
  const listen = fakeListen()
  const dropbox = createDropbox({ secrets, storage: memory(), fetch, dir: join(dir, 'cloud-dropbox'), listen: listen.listen, sleep: async () => {} })
  const sign = async () => {
    const st = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
    listen.visit(`/dropbox?code=THE-CODE&state=${st}`)
    await dropbox.auth.settled()
  }
  await sign() // GRANT-1, its access token already stale (expires_in 1 s)
  const st = new URL((await dropbox.handlers['dropbox.connect']()).authorizeUrl).searchParams.get('state')
  const renewing = dropbox.auth.token().catch((e) => e.code) // with GRANT-1, hangs
  listen.visit(`/dropbox?code=THE-CODE&state=${st}`)
  await dropbox.auth.settled() // GRANT-2 kept
  releaseRenewal()
  assert.equal(await renewing, 'signed_out')
  const kept = await createVault({ keyFile: join(dir, 'dropbox.key') }).open(secrets.m.get(SECRET_KEY))
  assert.match(kept, /^GRANT-2-/, 'the renewal of the old grant forgot nothing')
  // Cancel answers once an answer already being kept is in, so the status is the true one.
  assert.equal((await dropbox.handlers['dropbox.cancel']()).state, 'signed-in')
})
