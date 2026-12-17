// Integration smoke test: starts each REAL helper (native and PowerShell) through createAimp() and
// checks its replies. Windows only. It never sends a control command to a running AIMP: the control
// assertion runs only when AIMP is closed.
//
// Keep every helper start in this one file: its tests run one after another, so the PowerShell
// helper's C# is compiled once and then cached. Another file would compile beside it, and a slow
// runner (arm64) then misses the first answer's timeout.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createAimp } from '../src/aimp.mjs'
import { KINDS } from './helper-kinds.mjs'

// First request: PowerShell start plus compiling the helper's C# (15 s grace) plus the 6 s timeout.
const TIMEOUT_MS = 30000

const PLAYER_NUMBERS = ['positionMs', 'durationMs', 'volume', 'version']
const PLAYER_BOOLEANS = ['mute', 'repeat', 'shuffle']
const TRACK_NUMBERS = ['headerSize', 'bitrate', 'channels', 'durationMs', 'fileSize', 'sampleRate', 'trackNumber']
const TRACK_STRINGS = ['album', 'artist', 'date', 'fileName', 'genre', 'title']

function assertState(s) {
  assert.equal(typeof s, 'object')
  assert.notEqual(s, null)
  assert.equal(typeof s.running, 'boolean')
  if (!s.running) return
  assert.ok(['playing', 'paused', 'stopped'].includes(s.state), `state: ${s.state}`)
  for (const k of PLAYER_NUMBERS) assert.equal(typeof s[k], 'number', k)
  for (const k of PLAYER_BOOLEANS) assert.equal(typeof s[k], 'boolean', k)
  // The track block is null when AIMP's shared memory cannot be read.
  if (s.track === null) return
  assert.equal(typeof s.track.active, 'boolean', 'track.active')
  for (const k of TRACK_NUMBERS) assert.equal(typeof s.track[k], 'number', `track.${k}`)
  for (const k of TRACK_STRINGS) assert.equal(typeof s.track[k], 'string', `track.${k}`)
}

for (const { kind, options, skip } of KINDS) {
  test(`the real ${kind} helper answers state, and a control command with AIMP closed is aimp_closed`, { skip, timeout: TIMEOUT_MS + 5000 }, async (t) => {
    const aimp = createAimp(options)
    try {
      const state = await aimp.request('state')
      assertState(state)
      if (state.running) {
        t.diagnostic('AIMP is running: control command not sent')
        return
      }
      // `pause` is the least disruptive control command, should AIMP open in between.
      await assert.rejects(aimp.request('pause'), (error) => error.code === 'aimp_closed')
    } finally {
      aimp.close()
    }
  })
}

const aimpIsRunning = () => execFileSync('tasklist', ['/FI', 'IMAGENAME eq AIMP.exe', '/FO', 'CSV', '/NH'], { encoding: 'utf8' }).includes('AIMP.exe')

// shellInfo starts nothing. A running AIMP is what the helpers answer with, whatever is installed.
for (const { kind, options, skip } of KINDS) {
  test(`the real ${kind} helper finds an AIMP unpacked in %LOCALAPPDATA%\\Programs`, { skip, timeout: TIMEOUT_MS + 5000 }, async (t) => {
    if (aimpIsRunning()) return t.skip('AIMP is running: the helper answers with that one')
    const root = mkdtempSync(join(tmpdir(), 'bside-aimp-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const exe = join(root, 'local', 'Programs', 'AIMP', 'AIMP.exe')
    mkdirSync(join(root, 'local', 'Programs', 'AIMP'), { recursive: true })
    writeFileSync(exe, '') // only looked for, never started
    // No Program Files AIMP. Windows names these variables in any case.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(programfiles|programfiles\(x86\)|programw6432|localappdata)$/i.test(k)))
    Object.assign(env, { ProgramFiles: join(root, 'pf'), 'ProgramFiles(x86)': join(root, 'pf86'), LOCALAPPDATA: join(root, 'local') })
    const aimp = createAimp({ ...options, spawnHelper: (spec) => spawn(spec.exe, spec.args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env }) })
    try {
      const info = await aimp.request('shellInfo', {}, { timeout: TIMEOUT_MS })
      assert.equal(info.edition, 'classic')
      assert.equal(info.classicExe.toLowerCase(), exe.toLowerCase())
    } finally {
      aimp.close()
    }
  })
}

test('the native helper under test is built for this PC (its PE machine), not run under emulation', { skip: KINDS[0].skip }, () => {
  const b = readFileSync(KINDS[0].options.nativePath)
  const pe = b.readUInt32LE(0x3c)
  assert.equal(b.toString('latin1', pe, pe + 4), 'PE\0\0')
  const machine = { x64: 0x8664, arm64: 0xaa64 }[process.arch]
  assert.equal(b.readUInt16LE(pe + 4), machine, `${process.arch} expects machine 0x${machine?.toString(16)}`)
})
