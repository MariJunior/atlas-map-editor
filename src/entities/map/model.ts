export type Coordinates = { lat: number; lon: number }
export type Position = Coordinates & { source: 'manual' | 'example' | 'provider' | 'map' }
export type MapViewport = { center: Position | null; zoom: number }
export type MapAppearance = {
  theme: number
  night: boolean
  labels: boolean
  transport: boolean
  poi: boolean
}
export type ColorValue = { hex: string; alpha: number }
export type GradientValue = {
  kind: 'linear' | 'radial'
  angle: number
  stops: { at: number; color: ColorValue }[]
}
export type Fill = GradientValue | ColorValue
export type Picture = Blob | string
export type MarkerAppearance = {
  shape: 'pin' | 'circle' | 'square'
  size: number
  fill: Fill
  ink: ColorValue
  icon: string
  image?: Picture
  replace: boolean
}
export type Typography = {
  size: number
  weight: number
  color: ColorValue
  align: 'left' | 'center' | 'right'
}
export type BalloonAppearance = {
  fill: Fill
  radius: number
  width: number
  line: ColorValue
  heading: Typography
  body: Typography
  button: { color: ColorValue; rounded: number; size: number; outline: boolean }
}
export type BalloonContent = {
  title: string
  description: string
  cover?: Picture
  alt: string
  cta: string
  url: string
}
export type MapMarker = {
  id: string
  position: Position | null
  style: MarkerAppearance
  balloon: BalloonAppearance
  content: BalloonContent
  enabled: boolean
}
export type MapDocument = {
  markers: MapMarker[]
  start: MapViewport
  appearance: MapAppearance
  fullscreen: boolean
}
export const color = (hex: string, alpha = 100): ColorValue => ({ hex, alpha })
export function paint(value: Fill): string {
  if ('hex' in value)
    return (
      value.hex +
      Math.round(value.alpha * 2.55 + 1e-8)
        .toString(16)
        .padStart(2, '0')
    )
  const stops = [...value.stops]
    .sort((a, b) => a.at - b.at)
    .map((s) => paint(s.color) + ' ' + s.at + '%')
    .join(',')
  return value.kind === 'linear'
    ? 'linear-gradient(' + value.angle + 'deg,' + stops + ')'
    : 'radial-gradient(circle,' + stops + ')'
}
export function parseCoordinates(input: string, swap = false): Position | null {
  const match = input.trim().match(/^([+-]?\d+(?:\.\d+)?)(?:\s*,\s*|\s+)([+-]?\d+(?:\.\d+)?)$/)
  if (!match) return null
  const lat = Number(match[swap ? 2 : 1]),
    lon = Number(match[swap ? 1 : 2])
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, source: 'manual' } : null
}
export function occupied(doc: MapDocument, point: Coordinates, except?: string) {
  return doc.markers.some(
    (m) =>
      m.id !== except &&
      m.position &&
      Math.abs(m.position.lat - point.lat) < 1e-6 &&
      Math.abs(m.position.lon - point.lon) < 1e-6,
  )
}
export const origin: Position = { lat: 59.94, lon: 30.316, source: 'example' }
export function marker(
  id: string,
  position: Position | null,
  title = 'Новая площадка',
  description = '',
  icon = 'pin',
  hex = '#603de2',
): MapMarker {
  return {
    id,
    position,
    enabled: true,
    style: {
      shape: 'pin',
      size: 44,
      fill: color(hex),
      ink: color('#ffffff'),
      icon,
      replace: false,
    },
    content: { title, description, alt: '', cta: '', url: '' },
    balloon: {
      fill: color('#ffffff'),
      radius: 16,
      width: 0,
      line: color('#dddde8'),
      heading: { size: 17, weight: 750, color: color('#202136'), align: 'left' },
      body: { size: 14, weight: 400, color: color('#484762'), align: 'left' },
      button: { size: 14, rounded: 10, outline: false, color: color('#5937db') },
    },
  }
}
export function example(): MapDocument {
  const print = marker(
    'print',
    origin,
    'Печатный двор',
    'Линогравюра в 19:00. Вход в мастерскую со двора.',
    'printer',
  )
  print.content.cover = '/workshop.svg'
  print.content.alt = 'Мастерские на фоне закатного солнца'
  return {
    markers: [
      print,
      marker(
        'coffee',
        { ...origin, lat: 59.943, lon: 30.303 },
        'Кофейня «Пена»',
        'Дегустация кофе и выставка керамики с 18:30.',
        'coffee',
        '#df4a29',
      ),
      marker(
        'stage',
        { ...origin, lat: 59.937, lon: 30.328 },
        'Летняя сцена',
        'Джазовое трио в 21:00. Вход со стороны сада.',
        'music',
        '#007963',
      ),
    ],
    appearance: { theme: 0, night: false, labels: true, transport: true, poi: true },
    start: { center: origin, zoom: 14 },
    fullscreen: true,
  }
}
