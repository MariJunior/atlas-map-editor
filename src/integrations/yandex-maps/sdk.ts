import * as React from 'react'
import * as ReactDOM from 'react-dom'
import type { LngLat } from '@yandex/ymaps3-types'
import type { Coordinates, Position } from '../../entities/map/model'
export const toLngLat = (p: Coordinates): LngLat => [p.lon, p.lat]
export const fromLngLat = ([lon, lat]: LngLat): Position => ({ lat, lon, source: 'map' })
export const hasKey = !!import.meta.env.VITE_YANDEX_MAPS_KEY
async function connect() {
  const script = document.createElement('script')
  script.src =
    'https://api-maps.yandex.ru/v3/?lang=ru_RU&apikey=' +
    encodeURIComponent(import.meta.env.VITE_YANDEX_MAPS_KEY)
  await new Promise<void>((resolve, reject) => {
    script.onload = () => resolve()
    script.onerror = () => reject(Error('SDK'))
    document.head.append(script)
  })
  await ymaps3.ready
  const { reactify } = await ymaps3.import('@yandex/ymaps3-reactify')
  return reactify.bindTo(React, ReactDOM).module(ymaps3)
}
export type SDK = Awaited<ReturnType<typeof connect>>
let connection: Promise<SDK> | undefined
export function load() {
  return (connection ??= Promise.race([
    connect(),
    new Promise<never>((_, reject) => setTimeout(() => reject(Error('timeout')), 18000)),
  ]))
}
