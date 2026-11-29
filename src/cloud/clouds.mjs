// Several connected clouds (OneDrive, Dropbox) as the one `cloud` the library and playback use:
// records and folders together, and each path handled by the cloud whose virtual root it is under.
import { isVirtualPath } from './library.mjs'

/** clouds: cloud libraries from createCloudLibrary (nulls are left out). */
export function combineClouds(list) {
  const clouds = list.filter(Boolean)
  if (clouds.length <= 1) return clouds[0] ?? null
  const owner = (path) => clouds.find((c) => c.owns?.(path)) ?? null
  return {
    ensureLoaded: () => Promise.all(clouds.map((c) => c.ensureLoaded())),
    records: () => clouds.flatMap((c) => c.records()),
    folderPaths: () => clouds.flatMap((c) => c.folderPaths?.() ?? []),
    folderRoots: () => clouds.flatMap((c) => c.folderRoots?.() ?? []),
    // The first cloud's (OneDrive's) folder, for code that knows one; thumbDirFor() picks per picture.
    thumbDir: clouds[0].thumbDir,
    thumbDirFor: (path) => owner(path)?.thumbDir ?? clouds[0].thumbDir,
    isCloudPath: isVirtualPath,
    owns: (path) => Boolean(owner(path)),
    status: () => {
      const all = clouds.map((c) => c.status())
      return {
        folders: all.flatMap((s) => s.folders),
        syncing: all.some((s) => s.syncing),
        readingTags: all.some((s) => s.readingTags),
        progress: all.find((s) => s.progress)?.progress ?? null,
        syncedAt: Math.max(0, ...all.map((s) => s.syncedAt ?? 0)) || null,
        error: all.find((s) => s.error)?.error ?? null
      }
    },
    touch: () => Promise.all(clouds.map((c) => c.touch())),
    localCopy: async (path) => (await owner(path)?.localCopy(path)) ?? null,
    lyricsCopy: async (path) => (await owner(path)?.lyricsCopy(path)) ?? null,
    playEntry: (path) => {
      const c = owner(path)
      if (!c) throw Object.assign(new Error('That track is in no connected cloud'), { code: 'not_found' })
      return c.playEntry(path)
    },
    pathOf: (fileName) => {
      for (const c of clouds) {
        const p = c.pathOf(fileName)
        if (p) return p
      }
      return null
    }
  }
}
