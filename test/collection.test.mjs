// "My whole collection" and "this folder" (src/library/collection.mjs): which tracks, in what order.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { collectionIds, folderFilter, MAX_COLLECTION, shuffleInPlace } from '../src/library/collection.mjs'

const B = String.fromCharCode(92)
const P = (...parts) => parts.join(B)
const ROOTS = [
  { path: P('C:', 'Music'), name: 'Music' },
  { path: P('D:', 'Hi-Fi'), name: 'Hi-Fi' },
  { path: B + B + 'b-side-onedrive' + B + 'F1' + B, name: 'Música en la nube' }
]
const FILES = {
  a: P('C:', 'Music', 'Jazz', 'Coltrane', 'Blue Train', '01.flac'),
  b: P('C:', 'Music', 'Jazz', 'Evans', '01.flac'),
  c: P('C:', 'Music', 'Rock', 'Álbum', '01.flac'),
  d: P('D:', 'Hi-Fi', 'Jazz', '01.flac'),
  e: B + B + P('b-side-onedrive', 'F1', 'Ríos', '01.flac'),
  f: P('C:', 'Music', 'loose.flac')
}
const tracks = Object.keys(FILES).map((id) => ({ id }))
const pathOf = (id) => FILES[id]
const ids = (folder, extra = {}) => collectionIds({ tracks, pathOf, roots: ROOTS, folder, shuffle: false, ...extra })

test('everything, in library order, when no folder is given', () => {
  assert.deepEqual(ids(undefined), { trackIds: ['a', 'b', 'c', 'd', 'e', 'f'], total: 6 })
  assert.deepEqual(ids(''), { trackIds: ['a', 'b', 'c', 'd', 'e', 'f'], total: 6 })
})

test('a library folder by its name, any folder inside one by name, or a full path', () => {
  assert.deepEqual(ids('hi-fi').trackIds, ['d'])
  assert.deepEqual(ids('MUSICA EN LA NUBE').trackIds, ['e'], 'a OneDrive folder, accents and case ignored')
  assert.deepEqual(ids('jazz').trackIds, ['a', 'b', 'd'], 'every Jazz folder inside the library')
  assert.deepEqual(ids('album').trackIds, ['c'])
  assert.deepEqual(ids('rios').trackIds, ['e'])
  assert.deepEqual(ids(P('C:', 'Music', 'Jazz') + B).trackIds, ['a', 'b'])
  assert.deepEqual(ids(P('c:', 'music', 'jazz', 'evans')).trackIds, ['b'])
  assert.equal(ids('Users'), null, 'a folder above the library is not part of it')
  assert.equal(ids('01.flac'), null, 'a file name is not a folder')
  assert.equal(ids('Nowhere'), null)
  assert.deepEqual(ids(P('C:', 'Nowhere')), { trackIds: [], total: 0 })
})

test('shuffled: the same tracks in another order, a bigger library cut to a random sample', () => {
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const r = collectionIds({ tracks, pathOf, roots: ROOTS, random })
  assert.equal(r.total, 6)
  assert.deepEqual([...r.trackIds].sort(), ['a', 'b', 'c', 'd', 'e', 'f'])
  assert.notDeepEqual(r.trackIds, ['a', 'b', 'c', 'd', 'e', 'f'])
  const many = Array.from({ length: MAX_COLLECTION + 50 }, (_, i) => ({ id: 't' + i }))
  const big = collectionIds({ tracks: many, pathOf: (id) => P('C:', 'Music', id + '.flac'), roots: ROOTS, random })
  assert.equal(big.total, MAX_COLLECTION + 50)
  assert.equal(big.trackIds.length, MAX_COLLECTION)
  assert.equal(new Set(big.trackIds).size, MAX_COLLECTION)
  assert.equal(collectionIds({ tracks, pathOf, roots: ROOTS, limit: 2, shuffle: false }).trackIds.length, 2)
  assert.deepEqual(collectionIds({ tracks: [{ id: 'x' }], pathOf: () => null, roots: ROOTS }), { trackIds: [], total: 0 }, 'a track without a file is left out')
})

test('within: the folders chosen by id, a OneDrive folder with its synced copy on the PC', () => {
  const r = collectionIds({ tracks, pathOf, roots: ROOTS, within: [P('D:', 'Hi-Fi'), B + B + 'b-side-onedrive' + B + 'F1' + B], shuffle: false })
  assert.deepEqual(r, { trackIds: ['d', 'e'], total: 2 })
})

test('aliasOf: a OneDrive track kept instead of its synced copy belongs to the PC folder too', () => {
  const aliasOf = (p) => (p === FILES.e ? P('C:', 'Music', 'Cloud', 'Ríos', '01.flac') : null)
  assert.deepEqual(collectionIds({ tracks, pathOf, roots: ROOTS, folder: 'Music', aliasOf, shuffle: false }).trackIds, ['a', 'b', 'c', 'e', 'f'])
  assert.deepEqual(collectionIds({ tracks, pathOf, roots: ROOTS, folder: 'cloud', aliasOf, shuffle: false }).trackIds, ['e'])
  assert.deepEqual(collectionIds({ tracks, pathOf, roots: ROOTS, within: [P('C:', 'Music', 'Cloud')], aliasOf, shuffle: false }).trackIds, ['e'])
  assert.deepEqual(collectionIds({ tracks, pathOf, roots: ROOTS, folder: P('C:', 'Music', 'Cloud'), aliasOf, shuffle: false }).trackIds, ['e'])
})

test('shuffleInPlace keeps every item', () => {
  const list = Array.from({ length: 100 }, (_, i) => i)
  shuffleInPlace(list)
  assert.deepEqual([...list].sort((x, y) => x - y), Array.from({ length: 100 }, (_, i) => i))
  assert.equal(folderFilter(undefined, ROOTS, [])('anything'), true)
})
