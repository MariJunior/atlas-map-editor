type Operation = 'suggest' | 'geocode'
type Environment = Record<string, string | undefined>
function reply(data: unknown, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'private, no-store' } })
}
function fail(error: string, status: number) {
  return reply({ error }, status)
}
type Suggestion = { title: { text: string }; subtitle?: { text: string }; uri?: string }
type Match = { GeoObject: { name: string; description?: string; Point: { pos: string } } }
export function normalizeSuggestions(rows: Suggestion[]) {
  return rows
    .map(({ title, subtitle, uri }) => ({ title: title.text, subtitle: subtitle?.text ?? '', uri }))
    .filter((row) => typeof row.title === 'string' && row.title)
}
export function normalizeMatches(rows: Match[]) {
  return rows.flatMap(({ GeoObject: g }) => {
    const [lon, lat] = g.Point.pos.trim().split(/\s+/).map(Number)
    return Math.abs(lat) <= 90 && Math.abs(lon) <= 180
      ? [{ title: g.name, subtitle: g.description ?? '', lat, lon }]
      : []
  })
}
export async function search(operation: Operation, request: Request, env: Environment) {
  if (request.method !== 'POST') return fail('method', 405)
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json')
    return fail('format', 415)
  if (Number(request.headers.get('content-length')) > 4096) return fail('size', 413)
  const body = await request.json().catch(() => null)
  const text = typeof body?.text === 'string' ? body.text.trim() : ''
  const suggest = operation === 'suggest'
  const uri = body?.uri
  if (
    uri !== undefined &&
    (suggest || typeof uri !== 'string' || uri.length > 2048 || !/^ymapsbm1:\/\//.test(uri))
  )
    return fail('uri', 400)
  if ((!uri && text.length < (suggest ? 3 : 1)) || text.length > 300) return fail('text', 400)
  const key = suggest ? env.YANDEX_SUGGEST_KEY : env.YANDEX_GEOCODER_KEY
  if (!key) return fail('configuration', 503)
  const url = new URL(
    suggest ? 'https://suggest-maps.yandex.ru/v1/suggest' : 'https://geocode-maps.yandex.ru/v1/',
  )
  const query: Record<string, string> = suggest
    ? { text, attrs: 'uri', types: 'biz,geo', lang: 'ru', ll: '30.31,59.94', spn: '0.8,0.5' }
    : { format: 'json', lang: 'ru_RU', ...(uri ? { uri } : { geocode: text }) }
  url.search = new URLSearchParams({ apikey: key, results: '5', ...query }).toString()
  try {
    const result = await fetch(url, {
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(6000)]),
      cache: 'no-store',
    })
    if (!result.ok)
      return result.status === 429
        ? fail('limit', 429)
        : result.status === 403
          ? fail('access', 403)
          : fail('provider', 502)
    const data = await result.json()
    return reply(
      suggest
        ? normalizeSuggestions(data.results ?? [])
        : normalizeMatches(data.response.GeoObjectCollection.featureMember),
    )
  } catch (error) {
    return error instanceof Error && error.name === 'TimeoutError'
      ? fail('timeout', 504)
      : fail('unavailable', 502)
  }
}
