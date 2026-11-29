// B-Side worker: answers the sidebar panel with AIMP's state and passes the panel's controls to
// AIMP through the local helper: the native one (downloaded from this version's release and
// checked against its pinned SHA-256, see src/native-helper.mjs), or native/aimp-helper.ps1 while
// there is none or when it cannot start. With "Connect OneDrive" the worker also talks to Microsoft
// (sign-in and Graph, read only; see src/cloud/). For agents, it serves B-Side's DJ (src/agent.mjs)
// on 127.0.0.1 only, unless the `agentAccess` setting is off. The status bar item shows what plays;
// it also keeps the worker running, so agents always reach the DJ and a OneDrive queue gets its
// next links with the panel closed.
import { createDj, createMcpServer } from './src/agent.mjs'
import { syncSkill } from './src/agent-skill.mjs'
import { createAimp } from './src/aimp.mjs'
import { createDropbox } from './src/cloud/dropbox.mjs'
import { createOneDrive } from './src/cloud/onedrive.mjs'
import { redact } from './src/cloud/redact.mjs'
import { connectNativeHelper, pluginVersion } from './src/native-helper.mjs'
import { cleanCloudLists } from './src/playback.mjs'
import { createHandlers } from './src/player.mjs'
import { trustSystemCertificates } from './src/system-ca.mjs'

let aimp = null
let native = null
let mcp = null
let statusTimer = null

// Orca's `secrets.protection`: 'os-keyring', 'unavailable', or null when this Orca cannot say.
const secretsProtection = (orca) => async () => {
  if (!orca.host?.has?.('secrets.protection')) return null
  const r = await orca.host.call('secrets.protection')
  return r?.status ?? null
}

export default function activate(orca, deps = {}) {
  // Everything B-Side logs goes through redact(): no token can reach Orca's plugin log.
  const log = (m) => orca.log?.(redact(m))
  // Before any request: trust the Windows certificate store too, so an antivirus or proxy that
  // re-signs TLS with a root Windows trusts does not make every request "fetch failed".
  trustSystemCertificates({ log, ...deps.systemCa })
  // One-off cloud play lists a previous worker left behind (they may hold download URLs).
  void cleanCloudLists(deps.queueDir).catch(() => {})
  const onedrive = deps.onedrive !== undefined ? deps.onedrive : createOneDrive({ secrets: orca.secrets ?? null, storage: orca.storage ?? null, protection: secretsProtection(orca), log, ...deps.onedriveOptions })
  const dropbox = deps.dropbox !== undefined ? deps.dropbox : createDropbox({ secrets: orca.secrets ?? null, storage: orca.storage ?? null, protection: secretsProtection(orca), log, ...deps.dropboxOptions })
  if (deps.aimp) aimp = deps.aimp
  else {
    native = connectNativeHelper({ settings: orca.settings ?? null, log, ...deps.native })
    aimp = native.attach(createAimp({ nativePath: null, ready: native.ready, log }))
  }
  const handlers = createHandlers({ aimp, settings: orca.settings ?? null, log, onedrive, dropbox, ...deps.handlers })
  for (const [name, handler] of Object.entries(handlers)) {
    orca.panels.handle(name, async (input) => {
      try {
        return await handler(input ?? {})
      } catch (error) {
        if (error.code !== 'aimp_closed') log(`${name}: ${error.code ?? 'error'} ${error.message}`)
        // Orca keeps only its own error codes across plugin.request, so B-Side's codes travel
        // in the answer and the panel turns them back into errors.
        return { error: { code: error.code ?? 'aimp_error', message: redact(error.message) } }
      }
    })
  }
  if (deps.agent !== false) startAgent(orca, handlers, log, deps.agent ?? {})
}

// The DJ for agents, the palette commands and the status bar item (see the header).
function startAgent(orca, handlers, log, { port, statusMs = 5000 } = {}) {
  // Closed unless the setting is readable and not off (it is on by default).
  const enabled = async () => {
    try {
      return (await orca.settings?.get?.('agentAccess')) !== false
    } catch {
      return false
    }
  }
  // The agent skill follows its setting (and the DJ's): written, kept up to date, or removed.
  let skillOn = null
  const skill = async () => {
    let on = false
    try {
      on = (await orca.settings?.get?.('agentSkill')) === true && (await enabled())
    } catch {
      return
    }
    if (on === skillOn) return
    skillOn = on
    const changed = await syncSkill(on).catch((error) => (log(`agent skill: ${error.code ?? error.message}`), []))
    for (const file of changed) log(`agent skill: ${on ? 'wrote' : 'removed'} ${file}`)
  }
  void skill()
  const dj = createDj(handlers)
  mcp = createMcpServer({ dj, version: pluginVersion(), enabled, log, ...(port ? { port } : {}) })
  // The port follows the setting: opened when it is on, closed when it is turned off.
  let reconciling = false
  const reconcile = async () => {
    if (reconciling) return
    reconciling = true
    try {
      const on = await enabled()
      if (on && !mcp.listening()) await mcp.listen()
      else if (!on && mcp.listening()) {
        await mcp.close()
        log('agent: Agent DJ is off; closed 127.0.0.1 for agents')
      }
    } finally {
      reconciling = false
    }
  }
  void reconcile()

  const run = (command) => async () => {
    try {
      await handlers['player.command']({ command })
    } catch (error) {
      return error.code === 'aimp_closed' ? 'AIMP is not running' : error.message
    }
    return null
  }
  for (const [id, command] of [['playPause', 'playPause'], ['next', 'next'], ['previous', 'previous']]) orca.commands?.register?.(id, run(command))

  if (!orca.host?.call) return
  let shown = ''
  const paint = async () => {
    let item = { text: 'B-Side', tone: 'neutral', tooltip: 'B-Side: open the panel to choose music' }
    try {
      const s = await handlers['player.state']()
      const t = s?.running ? s.track : null
      if (t) {
        const line = [t.title, t.artist].filter(Boolean).join(' — ')
        item = { text: line.length > 42 ? line.slice(0, 41) + '…' : line, tone: s.state === 'playing' ? 'accent' : 'neutral', tooltip: `${s.state === 'playing' ? 'Playing' : 'Paused'}: ${line}${t.album ? ` (${t.album})` : ''}. Press to play or pause.` }
      }
    } catch {
      /* AIMP or the helper is starting: keep the plain item */
    }
    const key = JSON.stringify(item)
    if (key === shown) return
    shown = key
    await orca.host.call('statusBar.update', { id: 'now', ...item }).catch(() => {})
  }
  void paint()
  let ticks = 0
  statusTimer = setInterval(() => {
    void paint()
    if (++ticks % 6 === 0) {
      // A changed setting, within half a minute.
      void reconcile()
      void skill()
    }
  }, statusMs)
  statusTimer.unref?.()
}

export function deactivate() {
  clearInterval(statusTimer)
  void mcp?.close()
  native?.dispose()
  aimp?.close()
}
