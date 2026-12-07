// The agent skill: a SKILL.md that teaches coding agents (Claude Code, Codex and others that read
// ~/.agents/skills) to use B-Side's DJ at http://127.0.0.1:<port>/dj/<tool> (src/agent.mjs). Written
// only while the `agentSkill` setting is on, only where the agent's own folder already exists
// (~/.claude, ~/.agents), never through a link or junction, and only over a file whose text is one
// B-Side wrote (the current text or PAST_SKILLS); turning the setting off removes those files and
// nothing else. MARKER tells a person reading the file where it comes from.
import { createHash } from 'node:crypto'
import { lstat, mkdir, readFile, realpath, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, relative } from 'node:path'
import { DJ_PATH, MCP_PORT } from './agent.mjs'

export const SKILL_NAME = 'b-side'
export const MARKER = '<!-- Written by the B-Side plugin for Orca; it removes this file when its "Agent skill" setting is off. -->'

export function skillTargets(home = homedir()) {
  return [join(home, '.claude'), join(home, '.agents')].map((root) => ({ root, file: join(root, 'skills', SKILL_NAME, 'SKILL.md') }))
}

export function skillText(port = MCP_PORT) {
  const base = `http://127.0.0.1:${port}${DJ_PATH}`
  return `---
name: ${SKILL_NAME}
description: Play and control the person's own music library through the B-Side plugin for Orca (AIMP on Windows) - what is playing, play, pause, next, previous, volume, search their artists, albums and tracks, play an album, an artist, a track or a playlist you build, shuffle the whole collection or a folder, and queue tracks. Use when the person asks for music, a song, an album, a playlist, "shuffle everything", "what's playing", to pause or skip, or to change the volume.
---

${MARKER}

# B-Side: the person's music, from the terminal

B-Side plays the person's own collection (their PC folders, OneDrive and Dropbox) in AIMP. Each action is a
POST of JSON to \`${base}<tool>\` on this computer (127.0.0.1 only). The answer is JSON:
\`text\` (say it to the person) and \`data\`. Errors come as \`{ "error": { "code", "message" } }\`.

PowerShell (keep \`charset=utf-8\`: Windows PowerShell 5.1 otherwise mangles accents and
Japanese or Chinese names):

\`\`\`powershell
Invoke-RestMethod -Method Post -ContentType 'application/json; charset=utf-8' -Uri '${base}now_playing' -Body '{}'
Invoke-RestMethod -Method Post -ContentType 'application/json; charset=utf-8' -Uri '${base}play' -Body '{"query":"Chrome Coastline"}'
\`\`\`

curl (Git Bash, macOS-style shells); pipe the body in, since on Windows a \`-d\` argument loses Japanese
or Chinese text:

\`\`\`sh
printf '%s' '{"query":"coast"}' | curl -s -X POST -H 'Content-Type: application/json; charset=utf-8' --data-binary @- ${base}search_library
\`\`\`

## Tools

| Tool | Body | Does |
|---|---|---|
| \`now_playing\` | \`{}\` | title, artist, album, playing or paused, position, volume |
| \`control\` | \`{"action":"pause"}\` | \`play\`, \`pause\`, \`toggle\`, \`next\`, \`previous\`, \`stop\`, \`shuffle_on\`, \`shuffle_off\`, \`repeat_on\`, \`repeat_off\` |
| \`set_volume\` | \`{"level":40}\` or \`{"change":-10}\` | volume 0 to 100 (raising it unmutes) |
| \`search_library\` | \`{"query":"rio","limit":10}\` | artists, albums and tracks with their ids; accents and case do not matter |
| \`play\` | one of \`{"albumId":"..."}\` (+ \`"trackId"\`), \`{"artistId":"..."}\`, \`{"trackIds":["...","..."]}\`, \`{"query":"...","kind":"album"}\` | replaces what plays |
| \`enqueue\` | \`{"trackIds":[...],"mode":"next"}\` or \`{"albumId":"...","mode":"end"}\` | adds after the playing track or at the end |
| \`play_collection\` | \`{}\`, \`{"folder":"Jazz"}\` or \`{"folder":"Jazz","shuffle":false}\` | plays everything, or one folder (a library, OneDrive or Dropbox folder, or any folder inside one, by name), shuffled unless \`shuffle\` is false |

## How to work

- To make a playlist: \`search_library\` for the tracks you want, then \`play\` with their \`trackIds\` in order.
- "Shuffle everything" or "play my Jazz folder": one \`play_collection\` call.
- Prefer ids from \`search_library\` over \`query\` when the name is ambiguous; say what you chose.
- Never raise the volume beyond what the person asked. Do not poll or loop: a request needs one call,
  or a search and then a play or enqueue.
- If the connection is refused, B-Side is not running in Orca or its "Agent DJ" setting is off: tell
  the person. B-Side never changes their files or accounts, and you should not try other ways in.
`
}

const sha = (text) => createHash('sha256').update(text).digest('hex')
// Every SKILL.md text a released B-Side wrote, by SHA-256: only those are B-Side's to replace or
// remove. Add the hash of the old text whenever skillText() changes.
export const PAST_SKILLS = new Set([
  'd4e9ac1f857043bc24824d50ede3710b6c00495291e2bbaa27c5481a30cf7289', // 2.5.0
  '9d3af0205073b91b54a6b0ee149e103ea959fb6606e50d0648736f293c08b8e0', // 2.5.1, 2.5.2
  '40d85595829df9a7ee7f52688fb291329b34e0244b6406636c502534badfe509' // 2.6.0
])
const isOurs = (text, port) => text === skillText(port) || PAST_SKILLS.has(sha(text))

// Whether `path` is a link (a symbolic link or, on Windows, a junction), which could send a write
// or a removal somewhere else.
const isLink = (fs, path) => fs.lstat(path).then((st) => st.isSymbolicLink(), () => false)

/** Writes or removes the skill to match `on`. Returns the files it wrote or removed. */
export async function syncSkill(on, { home = homedir(), port = MCP_PORT, fs = { lstat, mkdir, readFile, realpath, rm, rmdir, stat, writeFile } } = {}) {
  const changed = []
  const text = skillText(port)
  for (const { root, file } of skillTargets(home)) {
    if (!(await fs.stat(root).then((st) => st.isDirectory(), () => false))) continue // that agent is not here
    const skills = join(root, 'skills')
    const dir = join(skills, SKILL_NAME)
    // No link or junction anywhere from the agent's folder down: each could send the write or the
    // removal somewhere else.
    let linked = false
    for (const p of [root, skills, dir, file]) if (await isLink(fs, p)) linked = true
    if (linked) continue
    const current = await fs.readFile(file, 'utf8').catch((e) => (e.code === 'ENOENT' ? null : undefined))
    if (current === undefined) continue // unreadable: not touched
    if (on) {
      if (current === text) continue
      if (current !== null && !isOurs(current, port)) continue // someone else's skill of that name
      await fs.mkdir(dir, { recursive: true })
      // The folder must really be inside the agent's skills folder (no link on the way).
      const expected = join(await fs.realpath(home), relative(home, dir))
      if ((await fs.realpath(dir)).toLowerCase() !== expected.toLowerCase()) continue
      await fs.writeFile(file, text, { encoding: 'utf8', flag: current === null ? 'wx' : 'w' })
      changed.push(file)
    } else if (current !== null && isOurs(current, port)) {
      await fs.rm(file, { force: true })
      await fs.rmdir(dir).catch(() => {}) // only when empty
      changed.push(file)
    }
  }
  return changed
}
