// "Connect Dropbox": B-Side's own Dropbox app ("B-Side Music Player", App key below: public, like
// OneDrive's client id; no secret is shipped), read only (scopes account_info.read,
// files.metadata.read, files.content.read), signed in with OAuth PKCE in the person's browser:
// the panel opens Dropbox's page, Dropbox sends the browser back to a one-off page this worker
// serves on 127.0.0.1:47731, and B-Side trades that code for a renewable grant.
//
// What is kept where (as for OneDrive, src/cloud/auth.mjs):
//   refresh token   Orca's encrypted plugin secrets (`secrets:own`), key SECRET_KEY, sealed with a
//                   key only the worker reads (vault.mjs, %LOCALAPPDATA%\B-Side\dropbox.key).
//   access token    this worker's memory only (about four hours), renewed from the refresh token.
// The library of the chosen folders is src/cloud/library.mjs over the `drive` below, under
// %LOCALAPPDATA%\B-Side\cloud-dropbox and the virtual root \\b-side-dropbox\. Nothing here writes,
// moves or deletes in Dropbox: the only calls are listing, metadata, temporary links and the
// sign-in itself.
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { authError } from './auth.mjs'
import { createGraph, graphError } from './graph.mjs'
import { createCloudLibrary } from './library.mjs'
import { createVault } from './vault.mjs'

export const APP_KEY = 's8oc3bkmak7zfva'
export const REDIRECT_PORT = 47731
export const REDIRECT_PATH = '/dropbox'
export const SECRET_KEY = 'dropbox.refreshToken'
export const DROPBOX_ROOT = '\\\\b-side-dropbox\\'
export const DROPBOX = { key: 'dropbox', label: 'Dropbox', root: DROPBOX_ROOT, myClouds: false }
export const AUTHORIZE_URL = 'https://www.dropbox.com/oauth2/authorize'
const TOKEN_URL = 'https://api.dropboxapi.com/oauth2/token'
const API = 'https://api.dropboxapi.com/2'
const WAIT_MS = 10 * 60 * 1000 // a sign-in left open in the browser this long is dropped
const EARLY_MS = 5 * 60 * 1000
const TIMEOUT_MS = 30000
const MAX_RETRIES = 3
const LIST_LIMIT = 2000
const MAX_ENTRIES = 200000

export function dropboxDir(env = process.env) {
  return join(env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'B-Side', 'cloud-dropbox')
}

const b64url = (buf) => Buffer.from(buf).toString('base64url')
const errorName = (body) => (body && typeof body.error === 'string' && /^[a-z_]{1,64}$/.test(body.error) ? body.error : null)

/** The page Dropbox sends the browser back to: only 127.0.0.1, one request that matches `state`. */
export function defaultListen(port, onRequest) {
  return new Promise((resolve, reject) => {
    const server = createServer((req, res) => onRequest(req, res))
    server.once('error', (error) => reject(authError(error.code === 'EADDRINUSE' ? 'port_busy' : 'auth_failed', `Cannot wait for Dropbox on 127.0.0.1:${port}`)))
    server.listen(port, '127.0.0.1', () => resolve({ close: () => new Promise((r) => server.close(() => r())) }))
  })
}

/**
 * The Dropbox sign-in. secrets: Orca's SecretsApi; protection(): Orca's secrets protection;
 * listen(port, onRequest): the loopback page (tests pass their own).
 */
export function createDropboxAuth({ secrets, vault = createVault(), protection = async () => null, appKey = APP_KEY, fetch: fetchImpl = globalThis.fetch, now = () => Date.now(), log = () => {}, listen = defaultListen, port = REDIRECT_PORT }) {
  let access = null
  let pending = null // { state, verifier, url, server, expiresAt, done }
  let lastError = null
  let refreshing = null
  let signedIn = null
  let session = 0
  let grant = 0 // rises with every grant kept or forgotten: what was cached for one is not for the next
  const redirectUri = `http://127.0.0.1:${port}${REDIRECT_PATH}`
  const configured = () => typeof appKey === 'string' && /^[a-z0-9]{8,32}$/.test(appKey)

  async function post(url, fields) {
    let res
    try {
      res = await fetchImpl(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(fields).toString(), signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' })
    } catch {
      throw authError('offline', "Dropbox's sign-in service did not answer")
    }
    let body = null
    try {
      body = await res.json()
    } catch {
      body = null
    }
    return { ok: res.ok, status: res.status, body }
  }

  async function storedRefresh() {
    if (!secrets?.get) return null
    const sealed = await secrets.get(SECRET_KEY)
    const v = typeof sealed === 'string' && sealed ? await vault.open(sealed) : null
    signedIn = typeof v === 'string' && v.length > 0
    return signedIn ? v : null
  }

  // Every write and removal of the stored grant (and its key) runs one at a time, each checking
  // the session inside: an answer for an older sign-in can neither overwrite nor delete a newer grant.
  let lock = Promise.resolve()
  const locked = (fn) => {
    const run = lock.then(fn)
    lock = run.catch(() => {})
    return run
  }

  // `still()`, when given, is asked inside the lock: false leaves everything as it is.
  const forget = (still = null) =>
    locked(async () => {
      if (still && !still()) return
      grant++
      access = null
      signedIn = false
      await Promise.resolve(secrets?.delete?.(SECRET_KEY)).catch(() => {})
      await vault.destroy()
    })

  async function checkKeyring() {
    let p = null
    try {
      p = await protection()
    } catch {
      p = null
    }
    if (p === 'unavailable') throw authError('no_keyring', 'This PC gives Orca no protected place for secrets, so B-Side does not sign in')
    if (!secrets?.get || !secrets?.set) throw authError('no_keyring', 'Orca did not give B-Side its secrets')
  }

  // `forGrant`: a renewal is for the grant it started with; another grant kept meanwhile wins.
  async function accept(body, at, forGrant = null) {
    if (at !== session) throw authError('signed_out', 'Signed out meanwhile')
    if (typeof body?.access_token !== 'string' || !body.access_token) throw authError('auth_failed', 'Dropbox answered without a token')
    const seconds = Number(body.expires_in) > 0 ? Number(body.expires_in) : 14400
    await locked(async () => {
      if (at !== session || (forGrant !== null && forGrant !== grant)) throw authError('signed_out', 'Signed out meanwhile')
      if (typeof body.refresh_token === 'string' && body.refresh_token) {
        await secrets.set(SECRET_KEY, await vault.seal(body.refresh_token))
        grant++
        signedIn = true
      }
      access = { token: body.access_token, expiresAt: now() + seconds * 1000 }
    })
  }

  async function stopPending(p) {
    if (!p) return
    p.cancelled = true
    clearTimeout(p.timer)
    await p.server?.close().catch(() => {})
    if (pending === p) pending = null
  }

  // The browser comes back with ?code&state (or ?error): answered with a short page, then traded.
  function onRequest(p) {
    return (req, res) => {
      let url = null
      try {
        url = new URL(req.url, 'http://127.0.0.1')
      } catch {
        url = null
      }
      if (!url || url.pathname !== REDIRECT_PATH || url.searchParams.get('state') !== p.state || p.answered) {
        res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found')
        return
      }
      p.answered = true
      const error = url.searchParams.get('error')
      const code = url.searchParams.get('code')
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' }).end(error ? 'B-Side: Dropbox was not connected. You can close this tab.' : 'B-Side got your answer and is finishing the Dropbox sign-in. You can close this tab and go back to Orca.')
      p.done = (async () => {
        try {
          if (error || !code) {
            lastError = error === 'access_denied' ? 'declined' : 'auth_failed'
            log(`dropbox: sign-in ended (${errorName({ error }) ?? 'no code'})`)
            return
          }
          const r = await post(TOKEN_URL, { grant_type: 'authorization_code', code, code_verifier: p.verifier, client_id: appKey, redirect_uri: redirectUri })
          if (!r.ok || typeof r.body?.refresh_token !== 'string') {
            lastError = 'auth_failed'
            log(`dropbox: sign-in refused (${errorName(r.body) ?? `HTTP ${r.status}`})`)
            return
          }
          await accept(r.body, p.session)
          lastError = null
          log('dropbox: signed in')
        } catch (e) {
          if (p.session === session) lastError = e.code === 'no_keyring' ? 'no_keyring' : 'auth_failed'
        } finally {
          await stopPending(p)
        }
      })()
    }
  }

  return {
    configured,
    /** Which grant is in use (it changes with every sign-in and sign-out). */
    grant: () => grant,

    /** { state: 'unconfigured'|'signed-out'|'pending'|'signed-in', authorizeUrl?, error? }. */
    async status() {
      if (!configured()) return { state: 'unconfigured' }
      if (pending && now() < pending.expiresAt && !pending.answered) return { state: 'pending', authorizeUrl: pending.url, expiresAt: pending.expiresAt }
      if (pending?.answered) await pending.done
      if (signedIn === null) await storedRefresh().catch(() => null)
      return signedIn ? { state: 'signed-in' } : lastError ? { state: 'signed-out', error: lastError } : { state: 'signed-out' }
    },

    /** Starts a sign-in: waits on 127.0.0.1 and returns Dropbox's page for the panel to open. */
    async start() {
      if (!configured()) throw authError('unconfigured', 'This version of B-Side has no Dropbox app key')
      await checkKeyring()
      await stopPending(pending)
      const at = ++session
      access = null
      lastError = null
      const verifier = b64url(randomBytes(48))
      const state = b64url(randomBytes(18))
      const url = new URL(AUTHORIZE_URL)
      for (const [k, v] of Object.entries({ client_id: appKey, response_type: 'code', code_challenge: b64url(createHash('sha256').update(verifier).digest()), code_challenge_method: 'S256', token_access_type: 'offline', redirect_uri: redirectUri, state })) url.searchParams.set(k, v)
      const p = { state, verifier, url: url.href, expiresAt: now() + WAIT_MS, session: at, answered: false, cancelled: false, done: null, server: null, timer: null }
      try {
        p.server = await listen(port, onRequest(p))
      } catch (error) {
        lastError = error.code === 'port_busy' ? 'port_busy' : 'auth_failed'
        throw error
      }
      if (at !== session) {
        await p.server.close().catch(() => {})
        throw authError('auth_failed', 'Another sign-in started')
      }
      p.timer = setTimeout(() => void stopPending(p), WAIT_MS)
      p.timer.unref?.()
      pending = p
      return { authorizeUrl: p.url, expiresAt: p.expiresAt }
    },

    // Stops waiting for Dropbox. An answer that already arrived and is being kept finishes first
    // (the status then says signed in: Disconnect undoes it).
    async cancel() {
      session++
      lastError = null
      await stopPending(pending)
      await locked(async () => {})
    },

    /** A valid access token for Dropbox's API; renews it when needed. Throws `signed_out`. */
    async token() {
      if (access && now() < access.expiresAt - EARLY_MS) return access.token
      refreshing ??= (async () => {
        const at = session
        const forGrant = grant
        const refresh = await storedRefresh()
        if (!refresh) throw authError('signed_out', 'Not signed in to Dropbox')
        const r = await post(TOKEN_URL, { grant_type: 'refresh_token', refresh_token: refresh, client_id: appKey })
        if (r.ok) return accept(r.body, at, forGrant)
        const name = errorName(r.body)
        log(`dropbox: renewing the sign-in failed (${name ?? `HTTP ${r.status}`})`)
        if (name === 'invalid_grant' || name === 'invalid_client') {
          // Only the grant this renewal used is forgotten, never a newer one (checked inside the lock).
          await forget(() => at === session && forGrant === grant)
          if (at !== session || forGrant !== grant) throw authError('signed_out', 'Signed out meanwhile')
          lastError = 'revoked'
          throw authError('signed_out', 'The Dropbox sign-in is no longer valid: connect again')
        }
        throw authError(r.status >= 500 ? 'offline' : 'auth_failed', 'Dropbox did not renew the sign-in')
      })().finally(() => {
        refreshing = null
      })
      await refreshing
      if (!access) throw authError('signed_out', 'Not signed in to Dropbox')
      return access.token
    },

    invalidate() {
      access = null
    },

    /**
     * Signs out: forgets every token on this PC, then tells Dropbox to drop the old grant (best
     * effort). A sign-in started meanwhile is a new session: its grant is never erased here.
     */
    async signOut() {
      // A token to revoke with, renewed from the stored grant when this worker has none (a restart).
      const token = await this.token().catch(() => null)
      const at = ++session
      lastError = null
      await stopPending(pending)
      await forget()
      await refreshing?.catch(() => {})
      if (at === session) await forget()
      if (token) await fetchImpl(`${API}/auth/token/revoke`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' }).catch(() => {})
    },

    /** For tests: resolves when the trade after the browser came back is over. */
    settled: async () => {
      await pending?.done
    }
  }
}

/** Dropbox's API, read only: JSON calls to api.dropboxapi.com with the access token. */
export function createDropboxApi({ auth, fetch: fetchImpl = globalThis.fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  return async function call(endpoint, body = null) {
    let renewed = false
    for (let attempt = 0; ; attempt++) {
      const token = await auth.token()
      let res
      try {
        res = await fetchImpl(`${API}/${endpoint}`, { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(TIMEOUT_MS), redirect: 'error' })
      } catch {
        if (attempt < MAX_RETRIES) {
          await sleep(1000 * 2 ** attempt)
          continue
        }
        throw graphError('offline', 'Dropbox did not answer')
      }
      if (res.status === 401 && !renewed) {
        renewed = true
        auth.invalidate()
        continue
      }
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_RETRIES) {
        const s = Number(res.headers?.get?.('retry-after'))
        await sleep(Number.isFinite(s) && s > 0 ? Math.min(s, 60) * 1000 : 1000 * 2 ** attempt)
        continue
      }
      let json = null
      try {
        json = await res.json()
      } catch {
        json = null
      }
      if (res.ok) return json
      // 409 carries Dropbox's reason: "path/not_found/..", "reset/.." (a cursor too old), ...
      const summary = String(json?.error_summary ?? '')
      const code = res.status === 401 ? 'signed_out' : res.status === 403 ? 'forbidden' : res.status === 429 ? 'busy' : /not_found/.test(summary) ? 'not_found' : /^reset/.test(summary) ? 'gone' : 'graph_error'
      throw graphError(code, `Dropbox refused the request (HTTP ${res.status})`, res.status)
    }
  }
}

const bare = (id) => String(id ?? '').replace(/^id:/, '')
const full = (id) => `id:${id}`
const parentOf = (pathLower) => pathLower.slice(0, Math.max(0, pathLower.lastIndexOf('/')))

/**
 * The library's drive over Dropbox (see src/cloud/library.mjs): items in Graph's shapes. Item ids are
 * Dropbox's without "id:". Dropbox gives paths, not parent ids, so every sync lists the chosen folder
 * whole (recursive) and links each entry to its folder by path; tags already read are kept by the
 * library when a file did not change.
 */
export function dropboxDrive({ call, download, grant = () => 0 }) {
  // The account's root, cached for the grant it was asked with; forget() or another grant asks again.
  let root = null // { id, grant, generation }
  let generation = 0
  const getRootId = async () => {
    if (root && root.grant === grant() && root.generation === generation) return root.id
    const asked = { grant: grant(), generation }
    const me = await call('users/get_current_account', null)
    if (typeof me?.account_id !== 'string') throw graphError('graph_error', 'Dropbox gave no account')
    const id = 'r' + createHash('sha256').update(me.account_id).digest('hex').slice(0, 24)
    if (asked.grant === grant() && asked.generation === generation) root = { id, ...asked }
    return id
  }
  const rootItem = async () => ({ id: await getRootId(), name: 'Dropbox', root: {}, folder: { childCount: 1 } })
  const shape = (e, parentId, atRoot = false) => ({
    id: bare(e.id),
    name: e.name,
    ...(e['.tag'] === 'folder' ? { folder: { childCount: 1 } } : { file: {}, size: Number(e.size) || 0, lastModifiedDateTime: e.server_modified }),
    parentReference: { id: parentId, ...(atRoot ? { path: '/drive/root:' } : {}) }
  })
  async function* listAll(path, recursive) {
    let page = await call('files/list_folder', { path, recursive, include_deleted: false, include_non_downloadable_files: false, limit: LIST_LIMIT })
    let guard = 0
    for (;;) {
      yield page.entries ?? []
      if (!page.has_more) return
      if (++guard > 10000) throw graphError('graph_error', 'Too many pages')
      page = await call('files/list_folder/continue', { cursor: page.cursor })
    }
  }
  return {
    /** Another sign-in may be another account: its root is asked again. */
    forget() {
      generation++
      root = null
    },
    root: rootItem,
    rootId: getRootId,
    async item(id) {
      if (id === (await getRootId())) return rootItem()
      const md = await call('files/get_metadata', { path: full(id) })
      const up = parentOf(String(md?.path_lower ?? ''))
      const parentId = up ? bare((await call('files/get_metadata', { path: up }))?.id) : await getRootId()
      return shape(md, parentId, !up)
    },
    async *children(id) {
      const path = id && id !== (await getRootId()) ? full(id) : ''
      const atRoot = !path
      const parent = id ?? (await getRootId())
      for await (const entries of listAll(path, false)) yield { value: entries.filter((e) => e['.tag'] === 'folder').map((e) => shape(e, parent, atRoot)) }
    },
    // One page with the whole folder; no deltaLink, so the next sync lists it whole again.
    async *delta(folderId) {
      const md = await call('files/get_metadata', { path: full(folderId) })
      const base = String(md?.path_lower ?? '')
      const entries = []
      for await (const page of listAll(full(folderId), true)) {
        entries.push(...page)
        if (entries.length > MAX_ENTRIES) throw graphError('too_big', 'That Dropbox folder holds more files than B-Side lists')
      }
      const ids = new Map([[base, folderId]])
      for (const e of entries) if (e['.tag'] === 'folder' && e.path_lower) ids.set(e.path_lower, bare(e.id))
      const value = []
      for (const e of entries) {
        if ((e['.tag'] !== 'file' && e['.tag'] !== 'folder') || !e.path_lower || e.path_lower === base) continue
        const parentId = ids.get(parentOf(e.path_lower))
        if (parentId) value.push(shape(e, parentId))
      }
      yield { value }
    },
    downloadUrl: async (id) => (await call('files/get_temporary_link', { path: full(id) }))?.link,
    download: (url, options) => download.download(url, options),
    range: (url, start, length) => download.range(url, start, length)
  }
}

/** "Connect Dropbox": the panel's `dropbox.*` requests (as createOneDrive in onedrive.mjs). */
export function createDropbox({ secrets = null, storage = null, protection, fetch, appKey, log = () => {}, onChange = () => {}, dir = dropboxDir(), now, sleep, keyFile, listen, port }) {
  const api = { onChange: null }
  const changed = () => (api.onChange ?? onChange)()
  const vault = createVault({ keyFile: keyFile ?? join(dirname(dir), 'dropbox.key') })
  const auth = createDropboxAuth({ secrets, vault, protection, fetch, log, ...(now ? { now } : {}), ...(appKey !== undefined ? { appKey } : {}), ...(listen ? { listen } : {}), ...(port ? { port } : {}) })
  const call = createDropboxApi({ auth, fetch, ...(sleep ? { sleep } : {}) })
  // Temporary links are plain https downloads: graph.mjs's token-less download and range serve them.
  const download = createGraph({ auth: null, fetch, ...(sleep ? { sleep } : {}) })
  const drive = dropboxDrive({ call, download, grant: () => auth.grant() })
  const signedIn = async () => (await auth.status()).state === 'signed-in'
  const cloud = createCloudLibrary({ drive, provider: DROPBOX, storage, log, onChange: changed, canSync: signedIn, dir, ...(now ? { now } : {}) })

  const status = async () => {
    await cloud.ensureLoaded()
    const a = await auth.status()
    if (a.state === 'signed-in') void cloud.touch().catch(() => {})
    // Signed out, the sign-in's reason (declined, revoked...) is the one to show; signed in, the sync's.
    const c = cloud.status()
    return { ...a, ...c, error: a.state === 'signed-in' ? c.error : (a.error ?? c.error ?? null) }
  }

  // Connect, Cancel and Disconnect run one at a time: a sign-in started while a disconnect clears
  // things waits for it, so nothing of the new sign-in (its grant, its folders) is erased.
  let life = Promise.resolve()
  const oneAtATime = (fn) => {
    const run = life.then(fn)
    life = run.catch(() => {})
    return run
  }
  const handlers = {
    'dropbox.status': status,
    'dropbox.connect': () =>
      oneAtATime(async () => {
        drive.forget()
        await auth.start()
        return status()
      }),
    'dropbox.cancel': () =>
      oneAtATime(async () => {
        await auth.cancel()
        return status()
      }),
    // Signs out and forgets the folders, the index and the downloaded pictures and lyrics on this PC.
    'dropbox.disconnect': () =>
      oneAtATime(async () => {
        cloud.cancel()
        await auth.signOut()
        drive.forget()
        await cloud.clear()
        return status()
      }),
    'dropbox.browse': async ({ id } = {}) => cloud.browse(id ?? null),
    'dropbox.setFolders': async ({ ids } = {}) => {
      const r = await cloud.setFolders(ids)
      return { ...r, ...(await status()) }
    },
    'dropbox.sync': async () => {
      if (!(await signedIn())) throw Object.assign(new Error('Not signed in to Dropbox'), { code: 'signed_out' })
      void cloud.sync()
      return status()
    }
  }

  return Object.assign(api, { auth, drive, cloud, handlers })
}
