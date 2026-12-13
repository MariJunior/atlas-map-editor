import { expect, it, vi } from 'vitest'
import { search } from '../server/search'
import { fromLngLat, toLngLat } from '../src/integrations/yandex-maps/sdk'
const post = (body: unknown) =>
  new Request('http://localhost/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
const env = { YANDEX_GEOCODER_KEY: 'server-only', YANDEX_SUGGEST_KEY: 'server-only' }
it('rejects short text and invalid URIs without consuming requests', async () => {
  expect((await search('suggest', post({ text: 'ab' }), env)).status).toBe(400)
  expect((await search('geocode', post({ uri: 'https://example.com' }), env)).status).toBe(400)
  expect((await search('suggest', post({ text: 'abcd' }), {})).status).toBe(503)
})
it('uses URI and converts longitude first at the boundary', async () => {
  const fetcher = vi.fn(async (url: URL) => {
    expect(url.searchParams.get('uri')).toBe('ymapsbm1://geo?data=a')
    expect(url.searchParams.has('geocode')).toBe(false)
    return Response.json({
      response: {
        GeoObjectCollection: {
          featureMember: [{ GeoObject: { name: 'A', Point: { pos: '30 59' } } }],
        },
      },
    })
  })
  vi.stubGlobal('fetch', fetcher)
  const rows = await (
    await search('geocode', post({ uri: 'ymapsbm1://geo?data=a', text: 'unused' }), env)
  ).json()
  expect(toLngLat(rows[0])).toEqual([30, 59])
  expect(fromLngLat([30, 59])).toMatchObject({ lat: 59, lon: 30 })
})
it.each([403, 429])('normalizes %s without provider details', async (status) => {
  vi.stubGlobal('fetch', async () => new Response('private', { status }))
  const response = await search('suggest', post({ text: 'abc' }), env)
  expect(response.status).toBe(status)
  expect(await response.text()).not.toContain('private')
})
