// install.ps1 and Orca's two keys for B-Side: icacerescai.b-side, and icaceresc.b-side for installs
// made before its GitHub account changed name. Runs the script's own functions in Windows PowerShell
// with a fake `orca`, so it installs nothing.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../install.ps1', import.meta.url))
const windows = { skip: process.platform !== 'win32' && 'Windows only' }

const HARNESS = String.raw`
$ErrorActionPreference = 'Stop'
$ast = [Management.Automation.Language.Parser]::ParseFile($env:BSIDE_INSTALLER, [ref]$null, [ref]$null)
foreach ($f in $ast.FindAll({ param($n) $n -is [Management.Automation.Language.FunctionDefinitionAst] }, $false)) { . ([scriptblock]::Create($f.Extent.Text)) }
foreach ($a in $ast.FindAll({ param($n) $n -is [Management.Automation.Language.AssignmentStatementAst] -and $n.Left.Extent.Text -match '^\$(FormerPluginKey|PluginKey|PluginSource)$' }, $false)) { . ([scriptblock]::Create($a.Extent.Text)) }
function orca { 'stub' }
$case = $env:BSIDE_CASE | ConvertFrom-Json
function Invoke-Orca {
  Write-Host "ORCA $args"
  if ($args[1] -eq 'list') { return $case.list }
  return $case.answer
}
try { Install-BSidePlugin } catch { Write-Host "THROWN $($_.Exception.Message)" }
`
const ok = { ok: true, exitCode: 0 }
const list = (...keys) => ({ ok: true, exitCode: 0, result: { plugins: keys.map((pluginKey) => ({ pluginKey })) } })
function install(plugins, answer = ok) {
  const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(HARNESS, 'utf16le').toString('base64')], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, BSIDE_INSTALLER: script, BSIDE_CASE: JSON.stringify({ list: plugins, answer }) }
  })
  return { out, calls: [...out.matchAll(/^ORCA (.*?)\r?$/gm)].map((m) => m[1]) }
}
const LIST = 'plugin list --json'
const MOVE = /orca plugin uninstall icaceresc\.b-side\r?\n\s+orca plugin install icacerescai\/b-side/

test('a PC without B-Side installs it from the current account', windows, () => {
  const { out, calls } = install(list('icaceresc.walkie', 'local.b-side'))
  assert.deepEqual(calls, [LIST, 'plugin install icacerescai/b-side --json'])
  assert.match(out, /B-Side is installed/)
})

test('an install under the current key is updated', windows, () => {
  const { out, calls } = install(list('icacerescai.b-side'))
  assert.deepEqual(calls, [LIST, 'plugin update icacerescai.b-side --json'])
  assert.doesNotMatch(out, /uninstall/)
})

test('an install under the former key is updated as it is, never installed twice', windows, () => {
  const { out, calls } = install(list('icaceresc.b-side'))
  assert.deepEqual(calls, [LIST, 'plugin update icaceresc.b-side --json'])
  assert.match(out, /up to date/)
  assert.match(out, MOVE)
})

test('a former key the catalog dropped keeps working, and the person is told how to move', windows, () => {
  const message = 'Could not download https://github.com/stablyai/orca-community-mirror.git: plugin icaceresc.b-side is not listed by marketplace abc'
  const { out, calls } = install(list('icaceresc.b-side'), { ok: false, exitCode: 1, error: { code: 'plugin_install_failed', message } })
  assert.equal(calls.length, 2)
  assert.match(out, /keeps working/)
  assert.match(out, MOVE)
  assert.doesNotMatch(out, /THROWN|up to date/)
})

test('any other failure under the former key is still an error', windows, () => {
  const { out } = install(list('icaceresc.b-side'), { ok: false, exitCode: 1, error: { code: 'git_auth_failed', message: 'no network' } })
  assert.match(out, /THROWN .*no network/)
})

test('with both keys installed, only the current one is updated and the old one is named', windows, () => {
  const { calls } = install(list('icaceresc.b-side', 'icacerescai.b-side'))
  assert.deepEqual(calls, [LIST, 'plugin update icacerescai.b-side --json'])
})
