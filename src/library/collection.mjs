// "My whole collection" and "this folder", in order or shuffled: the track ids to hand to playback.
// Pure: the library passes its tracks, their paths and its folders (local roots and OneDrive's
// virtual roots, each with the name the person sees).
import { win32 } from 'node:path'
import { pathKey } from './model.mjs'

export const MAX_COLLECTION = 5000 // playback's MAX_TRACKS: a bigger library plays a random sample

const SEP = '\\'
const fold = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
const dirKey = (p) => pathKey(p).replace(/[\\/]+$/, '')

/** Fisher-Yates, in place; `random` returns [0, 1). */
export function shuffleInPlace(list, random = Math.random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const x = list[i]
    list[i] = list[j]
    list[j] = x
  }
  return list
}

/**
 * Which tracks a folder means. `folder` is a full path (C:\Music\Jazz, or a OneDrive virtual path),
 * the name of a library folder ("Música", a connected OneDrive folder's name), or the name of any
 * folder inside one ("Hi-Fi Collection", an artist's or an album's folder); accents and case do not
 * matter. Returns a predicate over a track's path, or null when nothing has that name.
 */
export function folderFilter(folder, roots, paths, aliasOf = () => null) {
  const given = String(folder ?? '').trim()
  if (!given) return () => true
  if (/[\\/:]/.test(given)) {
    const key = dirKey(given) + SEP
    return either((p) => pathKey(p).startsWith(key), aliasOf)
  }
  const q = fold(given)
  const rootKeys = roots.map((r) => ({ key: dirKey(r.path) + SEP, name: fold(r.name) }))
  const named = rootKeys.filter((r) => r.name === q).map((r) => r.key)
  if (named.length) return either((p) => named.some((k) => pathKey(p).startsWith(k)), aliasOf)
  // A folder inside a library folder: any directory between the root and the file.
  const inside = (p) => {
    const key = pathKey(p)
    const root = rootKeys.find((r) => key.startsWith(r.key))
    if (!root) return false
    const dirs = win32.dirname(p).slice(root.key.length).split(/[\\/]/)
    return dirs.some((d) => d && fold(d) === q)
  }
  const found = either(inside, aliasOf)
  for (const p of paths) if (found(p)) return found
  return null
}

// A track matches by its own path or by its alias (a OneDrive track's synced copy on this PC).
const either = (keep, aliasOf) => (p) => {
  if (keep(p)) return true
  const twin = aliasOf(p)
  return Boolean(twin) && keep(twin)
}

/**
 * The ids to play: every track (or a folder's), in library order or shuffled, at most `limit`.
 * Returns { trackIds, total } (total before the limit), or null for an unknown folder.
 */
export function collectionIds({ tracks, pathOf, roots = [], folder, within, aliasOf = () => null, shuffle = true, limit = MAX_COLLECTION, random = Math.random }) {
  const withPath = tracks.map((t) => ({ id: t.id, path: pathOf(t.id) })).filter((t) => t.path)
  // `within`: the paths of the folders chosen by id (a folder and its synced copy on the PC).
  const keys = within?.map((p) => dirKey(p) + SEP)
  const keep = keys ? either((p) => keys.some((k) => pathKey(p).startsWith(k)), aliasOf) : folderFilter(folder, roots, withPath.map((t) => t.path), aliasOf)
  if (!keep) return null
  const ids = withPath.filter((t) => keep(t.path)).map((t) => t.id)
  const total = ids.length
  if (shuffle) shuffleInPlace(ids, random)
  const n = Math.max(1, Math.min(MAX_COLLECTION, Number.isInteger(limit) ? limit : MAX_COLLECTION))
  return { trackIds: ids.slice(0, n), total }
}
