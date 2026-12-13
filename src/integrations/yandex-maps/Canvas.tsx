import { Component, useState, useMemo, useEffect, type ReactNode } from 'react'
import type { BehaviorType } from '@yandex/ymaps3-types'
import { MapPinned } from 'lucide-react'
import type { MapMarker, MapAppearance, Position } from '../../entities/map/model'
import { customize } from '../../features/map-appearance/palettes'
import { hasKey, load, fromLngLat, toLngLat, type SDK } from './sdk'
export type Camera = { center: Position; zoom: number }
type Props = {
  target: Camera
  appearance: MapAppearance
  markers: MapMarker[]
  active?: string
  full: boolean
  editable: boolean
  placingId?: string
  onCamera: (v: Camera) => void
  onClick: (p: Position) => void
  onDrop: (m: MapMarker, p: Position) => void
  render: (m: MapMarker) => ReactNode
}
function MapLayer({
  sdk,
  target,
  appearance,
  markers,
  active,
  full,
  editable,
  placingId,
  onCamera,
  onClick,
  onDrop,
  render,
}: Props & { sdk: SDK }) {
  const { YMap, YMapListener, YMapDefaultFeaturesLayer, YMapDefaultSchemeLayer, YMapMarker } = sdk
  const location = useMemo(() => ({ center: toLngLat(target.center), zoom: target.zoom }), [target])
  const customization = useMemo(() => customize(appearance), [appearance])
  const behaviors = useMemo<BehaviorType[]>(
    () => (full ? ['drag', 'pinchZoom', 'scrollZoom', 'dblClick'] : ['drag', 'pinchZoom']),
    [full],
  )
  return (
    <YMap
      mode="vector"
      location={location}
      behaviors={behaviors}
      zoomRange={{ min: 2, max: 20 }}
      theme={appearance.night ? 'dark' : 'light'}
    >
      <YMapDefaultSchemeLayer customization={customization} />
      <YMapDefaultFeaturesLayer />
      <YMapListener
        onClick={(object, event) => {
          if (object?.type !== 'marker') onClick(fromLngLat(event.coordinates))
        }}
        onUpdate={({ location }) =>
          onCamera({ center: fromLngLat(location.center), zoom: location.zoom })
        }
      />
      {markers.map(
        (m) =>
          m.position && (
            <YMapMarker
              key={m.id}
              coordinates={toLngLat(m.position)}
              draggable={editable && (!placingId || placingId === m.id)}
              zIndex={m.id === active ? 10 : 1}
              onDragEnd={(coords) => onDrop(m, fromLngLat(coords))}
            >
              {render(m)}
            </YMapMarker>
          ),
      )}
    </YMap>
  )
}
function Notice({ failed = false }) {
  return (
    <section className="notice" role="status">
      <MapPinned size={34} className="text-accent" />
      <strong>
        {!hasKey ? 'Подключите Яндекс Карты' : failed ? 'Карта недоступна' : 'Загружаем карту…'}
      </strong>
      {!hasKey ? (
        <p>
          Для карты нужен ключ JS API в <code>.env.local</code>. После настройки перезапустите
          сервер. Оформление можно менять уже сейчас.
        </p>
      ) : (
        failed && (
          <>
            <p>Проверьте соединение и ограничения домена для ключа.</p>
            <button className="primary" onClick={() => window.location.reload()}>
              Повторить
            </button>
          </>
        )
      )}
    </section>
  )
}
class MapBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <Notice failed /> : this.props.children
  }
}
export function Canvas(props: Props) {
  const [sdk, setSdk] = useState<SDK>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (hasKey) load().then(setSdk, () => setFailed(true))
  }, [])
  return (
    <MapBoundary>
      {sdk ? <MapLayer {...props} sdk={sdk} /> : <Notice failed={failed} />}
    </MapBoundary>
  )
}
