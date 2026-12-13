import type { Picture } from '../../entities/map/model'
// Preserve binary uploads in WebKit profiles without IndexedDB File support.
type StoredPicture = string | { bytes: ArrayBuffer; type: string } | undefined
const buffers = new WeakMap<Blob, Promise<ArrayBuffer>>()
export async function encode(value?: Picture): Promise<StoredPicture> {
  if (!(value instanceof Blob)) return value
  if (!buffers.has(value)) buffers.set(value, value.arrayBuffer())
  return { type: value.type, bytes: await buffers.get(value)! }
}
export function decode(value: StoredPicture | Blob) {
  return value && typeof value === 'object' && !(value instanceof Blob)
    ? new Blob([value.bytes], { type: value.type })
    : value
}
