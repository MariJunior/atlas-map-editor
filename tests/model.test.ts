import { expect, it } from 'vitest'
import {
  example,
  occupied,
  origin,
  parseCoordinates,
  paint,
  color,
} from '../src/entities/map/model'
import { draft, serialize, deserialize } from '../src/shared/lib/storage'
import { initial, reducer } from '../src/app/history'
it('parses explicit coordinate order, including zero', () => {
  expect(parseCoordinates('59.2, 30')).toEqual(parseCoordinates('30 59.2', true))
  expect(parseCoordinates('0 0')?.lat).toBe(0)
  for (const v of ['91,0', '1,181', '1 2 3', '1.2']) expect(parseCoordinates(v)).toBeNull()
})
it('excludes map and provider positions from drafts', () => {
  const d = example()
  d.start.center = { ...origin, source: 'provider' }
  d.markers[0].position = { ...origin, source: 'map' }
  d.markers[1].position = parseCoordinates('0,0')
  const restored = draft(d).document
  expect(restored.start.center).toBeNull()
  expect(restored.markers[0].position).toBeNull()
  expect(restored.markers[1].position?.lon).toBe(0)
  expect(occupied(d, origin)).toBe(true)
  expect(occupied(d, origin, 'print')).toBe(false)
})
it('undoes a group and discards redo on new edits', () => {
  const h = initial()
  const action = { type: 'edit' as const, change: example, group: 'test' }
  const next = reducer(reducer(h, action), action)
  expect(next.past).toHaveLength(1)
  const back = reducer(next, { type: 'undo' })
  expect(back.present).toBe(h.present)
  expect(reducer(back, { type: 'redo' }).present).toBe(next.present)
  expect(reducer(back, action).future).toHaveLength(0)
})
it('roundtrips binary uploads without persisting object URLs', async () => {
  const d = example()
  d.markers[0].style.image = new Blob(['art'], { type: 'image/svg+xml' })
  const image = deserialize(await serialize(d)).markers[0].style.image as Blob
  expect(image.type).toBe('image/svg+xml')
  expect(await image.text()).toBe('art')
})
it('orders stops without mutating them', () => {
  const stops = [
    { at: 100, color: color('#000000') },
    { at: 0, color: color('#ffffff', 50) },
  ]
  expect(paint({ kind: 'linear', angle: 90, stops })).toBe(
    'linear-gradient(90deg,#ffffff80 0%,#000000ff 100%)',
  )
  expect(stops[0].at).toBe(100)
})
