// Where each REAL helper (native and PowerShell) looks for a classic AIMP: an AIMP unpacked in
// %LOCALAPPDATA%\Programs\AIMP (the official build without installer) before the Store edition.
// Windows only; shellInfo starts nothing. A running AIMP is what the helpers answer with, whatever
// is installed, so the test is skipped then.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createAimp } from '../src/aimp.mjs'
import { KINDS } from './helper-kinds.mjs'

const TIMEOUT_MS = 60000
const running = () => execFileSync('tasklist', ['/FI', 'IMAGENAME eq AIMP.exe', '/FO', 'CSV', '/NH'], { encoding: 'utf8' }).includes('AIMP.exe')

for (const { kind, options, skip } of KINDS) {
  test(`the real ${kind} helper finds an AIMP unpacked in %LOCALAPPDATA%\\Programs`, { skip, timeout: TIMEOUT_MS }, async (t) => {
    if (running()) return t.skip('AIMP is running: the helper answers with that one')
    const root = mkdtempSync(join(tmpdir(), 'bside-aimp-'))
    t.after(() => rmSync(root, { recursive: true, force: true }))
    const exe = join(root, 'local', 'Programs', 'AIMP', 'AIMP.exe')
    mkdirSync(join(root, 'local', 'Programs', 'AIMP'), { recursive: true })
    writeFileSync(exe, '') // only looked for, never started
    // No Program Files AIMP. Windows names these two variables in any case.
    const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(programfiles|programfiles\(x86\)|programw6432|localappdata)$/i.test(k)))
    Object.assign(env, { ProgramFiles: join(root, 'pf'), 'ProgramFiles(x86)': join(root, 'pf86'), LOCALAPPDATA: join(root, 'local') })
    const aimp = createAimp({ ...options, spawnHelper: (spec) => spawn(spec.exe, spec.args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env }) })
    try {
      const info = await aimp.request('shellInfo', {}, { timeout: 30000 })
      assert.equal(info.edition, 'classic')
      assert.equal(info.classicExe.toLowerCase(), exe.toLowerCase())
    } finally {
      aimp.close()
    }
  })
}
