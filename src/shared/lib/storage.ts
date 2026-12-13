import type { MapDocument, Position } from '../../entities/map/model'
function persistable(p: Position | null) {
  return p && (p.source === 'manual' || p.source === 'example')
    ? { lat: p.lat, lon: p.lon, source: p.source }
    : null
}
export function draft(doc: MapDocument) {
  return {
    version: 1,
    document: {
      ...doc,
      start: { ...doc.start, center: persistable(doc.start.center) },
      markers: doc.markers.map((m) => ({ ...m, position: persistable(m.position) })),
    },
  }
}
import { encode, decode } from './pictures'
export async function serialize(doc: MapDocument) {
  const data = draft(doc)
  const markers = await Promise.all(
    data.document.markers.map(async (m) => ({
      ...m,
      style: { ...m.style, image: await encode(m.style.image) },
      content: { ...m.content, cover: await encode(m.content.cover) },
    })),
  )
  return { ...data, document: { ...data.document, markers } }
}
type Stored = Awaited<ReturnType<typeof serialize>>
export function deserialize({ document }: Stored): MapDocument {
  return {
    ...document,
    markers: document.markers.map((m) => ({
      ...m,
      style: { ...m.style, image: decode(m.style.image) },
      content: { ...m.content, cover: decode(m.content.cover) },
    })),
  }
}
function database(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('atlas', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('local')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('blocked'))
  })
}
export async function restore(): Promise<MapDocument | undefined> {
  const db = await database()
  try {
    const value = await new Promise<Stored | undefined>((resolve, reject) => {
      const read = db.transaction('local').objectStore('local').get('draft')
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject(read.error)
    })
    if (value && (value.version !== 1 || !Array.isArray(value.document?.markers)))
      throw Error('version')
    return value ? deserialize(value) : undefined
  } finally {
    db.close()
  }
}
let revision = 0
export async function save(doc: MapDocument) {
  const request = ++revision
  const value = await serialize(doc)
  if (request !== revision) return
  const db = await database()
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('local', 'readwrite')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      tx.objectStore('local').put(value, 'draft')
    })
  } finally {
    db.close()
  }
}
