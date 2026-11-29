// One-off probe for B-Side phase 2 (project/plans/bside-clouds.md): does picking a FOLDER in
// Google's native Picker, with only the `drive.file` scope, let an app read the files and
// subfolders inside it, and files added later? Not part of the plugin; nothing here is kept.
//
//   node scripts/drive-picker-probe.mjs <CLIENT_ID>
//
// CLIENT_ID: an OAuth client of type "Desktop app" in a Google Cloud project in Testing mode, with
// the Drive API and the Google Picker API on (steps: project/guided-sessions.md). If Google refuses
// the exchange without a secret, set the environment variable GOOGLE_PROBE_CLIENT_SECRET and run
// again (a desktop client's secret is not confidential, but this script never prints it).
//
// What it does: opens Google's Picker in the default browser (PKCE, loopback 127.0.0.1), receives
// the picked ids, then only reads: lists each picked folder and one level of subfolders, asks
// `isAppAuthorized`, and reads the first 16 bytes of each file. It prints names and HTTP statuses,
// never a token. It looks again after AGAIN_SECONDS (default 180: time to add a track in Drive),
// then revokes the grant.
//
//   node scripts/drive-picker-probe.mjs <CLIENT_ID> [AGAIN_SECONDS]
import { spawn } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { createServer } from 'node:http'

const clientId = process.argv[2]
if (!clientId || !/\.apps\.googleusercontent\.com$/.test(clientId)) {
  console.error('usage: node scripts/drive-picker-probe.mjs <CLIENT_ID ending in .apps.googleusercontent.com>')
  process.exit(2)
}
const secret = process.env.GOOGLE_PROBE_CLIENT_SECRET || null
const DRIVE = 'https://www.googleapis.com/drive/v3'
const FOLDER = 'application/vnd.google-apps.folder'
const b64url = (buf) => buf.toString('base64url')
const verifier = b64url(randomBytes(48))
const challenge = b64url(createHash('sha256').update(verifier).digest())
const state = b64url(randomBytes(16))

// 1. Loopback callback on a free port.
const got = await new Promise((resolve, reject) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1')
    // Only Google's answer to this request ends the wait: anything else (a favicon, a stale tab) is refused.
    if (url.pathname !== '/callback' || url.searchParams.get('state') !== state) return res.writeHead(404).end()
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('B-Side probe: you can close this tab and go back to the terminal.')
    server.close()
    if (url.searchParams.get('error')) return reject(new Error('Google answered: ' + url.searchParams.get('error')))
    if (!url.searchParams.get('code')) return reject(new Error('Google sent no code'))
    resolve({ code: url.searchParams.get('code'), picked: (url.searchParams.get('picked_file_ids') || '').split(',').filter(Boolean), redirect: server.redirect })
  })
  server.listen(0, '127.0.0.1', () => {
    server.redirect = `http://127.0.0.1:${server.address().port}/callback`
    const auth = new URL('https://accounts.google.com/o/oauth2/v2/auth')
    for (const [k, v] of Object.entries({ client_id: clientId, redirect_uri: server.redirect, response_type: 'code', scope: 'https://www.googleapis.com/auth/drive.file', access_type: 'offline', prompt: 'consent', trigger_onepick: 'true', allow_multiple: 'true', allow_folder_selection: 'true', code_challenge: challenge, code_challenge_method: 'S256', state })) auth.searchParams.set(k, v)
    console.log('Opening Google in your browser. Pick ONLY the test folder, then Insert.')
    console.log('If no tab opens, paste this address in the browser:\n' + auth.href)
    spawn('rundll32', ['url.dll,FileProtocolHandler', auth.href], { stdio: 'ignore', windowsHide: true }).on('error', () => {})
  })
})
console.log(`Picked ${got.picked.length} item(s).`)

// 2. Code -> tokens (PKCE; the secret only if one was given).
const form = new URLSearchParams({ client_id: clientId, code: got.code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: got.redirect })
if (secret) form.set('client_secret', secret)
const tokenRes = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: form })
if (!tokenRes.ok) {
  const body = await tokenRes.json().catch(() => ({}))
  console.error(`Token exchange refused: HTTP ${tokenRes.status} ${body.error ?? ''} ${secret ? '' : '(try again with GOOGLE_PROBE_CLIENT_SECRET set)'}`)
  process.exit(1)
}
const { access_token: token, refresh_token: refresh } = await tokenRes.json()
console.log(`Exchanged without a secret: ${secret ? 'no (secret given)' : 'YES'}; refresh token: ${refresh ? 'yes' : 'no'}`)
const get = (path, headers = {}) => fetch(DRIVE + path, { headers: { Authorization: `Bearer ${token}`, ...headers } })

// 3. What the grant reaches.
async function look(id, depth = 0) {
  const pad = '  '.repeat(depth)
  const meta = await get(`/files/${encodeURIComponent(id)}?fields=id,name,mimeType,isAppAuthorized`)
  if (!meta.ok) return console.log(`${pad}- ${id}: metadata HTTP ${meta.status}`)
  const f = await meta.json()
  if (f.mimeType !== FOLDER) {
    // The first 16 bytes only (a FLAC starts with "fLaC"): proof of reading without downloading the track.
    const r = await get(`/files/${encodeURIComponent(id)}?alt=media`, { Range: 'bytes=0-15' })
    // Bounded even if the server ignores Range: read the first chunk only, then cancel the body.
    let bytes = null
    if (r.ok && r.body) {
      const reader = r.body.getReader()
      const { value } = await reader.read()
      await reader.cancel().catch(() => {})
      bytes = Buffer.from(value ?? []).subarray(0, 16)
    } else await r.body?.cancel().catch(() => {})
    return console.log(`${pad}- ${f.name}: isAppAuthorized=${f.isAppAuthorized}, read first bytes: HTTP ${r.status}${bytes ? ` (${bytes.length} bytes, starts "${bytes.subarray(0, 4).toString('latin1')}")` : ''}`)
  }
  console.log(`${pad}+ ${f.name}/ (folder): isAppAuthorized=${f.isAppAuthorized}`)
  const list = await get(`/files?q=${encodeURIComponent(`'${id}' in parents and trashed = false`)}&fields=files(id,name,mimeType)&pageSize=100`)
  if (!list.ok) return console.log(`${pad}  listing its contents: HTTP ${list.status}`)
  const { files = [] } = await list.json()
  console.log(`${pad}  listing its contents: ${files.length} item(s) visible`)
  for (const child of files) if (depth < 2) await look(child.id, depth + 1)
}
const round = async (n) => {
  console.log(`\n--- Look ${n} ---`)
  for (const id of got.picked) await look(id)
}
try {
  await round(1)
  const again = Math.max(10, Math.min(1800, Number(process.argv[3]) || 180))
  console.log(`\nNow add a new track to the folder (or a subfolder) in Drive: looking again in ${again} s.`)
  await new Promise((r) => setTimeout(r, again * 1000))
  await round(2)
} finally {
  // 4. Leave nothing behind, whatever happened above.
  const revoke = await fetch('https://oauth2.googleapis.com/revoke', { method: 'POST', body: new URLSearchParams({ token: refresh || token }) }).catch(() => null)
  if (revoke?.ok) console.log('\nGrant revoked (HTTP 200). You can confirm at myaccount.google.com/permissions.')
  else console.log(`\nCOULD NOT REVOKE (${revoke ? 'HTTP ' + revoke.status : 'no answer'}): remove "B-Side test" at myaccount.google.com/permissions now.`)
}
