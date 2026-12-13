import { useDocument } from '../../app/history'
import { Range, Toggle } from '../../shared/ui/Fields'
import { palettes, swatches } from '../map-appearance/palettes'
import type { Camera } from '../../integrations/yandex-maps/Canvas'
export function Settings({
  camera,
  zoom,
  save,
  locate,
  reset,
}: {
  camera: Camera
  zoom: (n: number) => void
  save: () => void
  locate: () => void
  reset: () => void
}) {
  const { doc, patch } = useDocument()
  const a = doc.appearance
  const update = (p: Partial<typeof a>) => patch({ appearance: { ...a, ...p } })
  return (
    <div className="stack">
      <h3>Начальный вид</h3>
      {!doc.start.center && <small>Уточните центр заново после восстановления.</small>}
      <small>
        Центр в прицеле · {camera.center.lat.toFixed(5)}, {camera.center.lon.toFixed(5)}
      </small>
      <Range label="Масштаб" min={2} max={20} value={Math.round(camera.zoom)} onChange={zoom} />
      <div className="row choices">
        <button onClick={locate}>Найти центр</button>
        <button className="primary" onClick={save}>
          Сохранить вид
        </button>
      </div>
      <Toggle
        label="Кнопка полного экрана"
        value={doc.fullscreen}
        onChange={(fullscreen) => patch({ fullscreen })}
      />
      <hr />
      <h3>Оформление карты</h3>
      <Toggle label="Ночной режим" value={a.night} onChange={(night) => update({ night })} />
      <div className="grid grid-cols-3 gap-2">
        {palettes.map(([title], i) => {
          const [land, building, road, water, park] = swatches(i, a.night)
          return (
            <button
              key={title}
              aria-pressed={a.theme === i}
              className="tile"
              onClick={() => update({ theme: i })}
            >
              <svg viewBox="0 0 96 52">
                <rect width="96" height="52" fill={land} />
                <path d="M0 0h44L0 39Z" fill={park} />
                <path d="M48 4h26v12H48zM5 38h30v14H5z" fill={building} />
                <path d="m0 14 96 27M18 52 47 0" stroke={road} strokeWidth="6" />
                <path d="M96 0H82Q73 40 34 52h32Q85 40 96 13" fill={water} />
              </svg>
              {title}
              <span>
                {[land, building, water, park].map((c, j) => (
                  <i key={j} style={{ background: c }} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <Toggle label="Улицы и районы" value={a.labels} onChange={(labels) => update({ labels })} />
      <Toggle
        label="Транспорт"
        value={a.transport}
        onChange={(transport) => update({ transport })}
      />
      <Toggle label="Городские объекты" value={a.poi} onChange={(poi) => update({ poi })} />
      <hr />
      <button onClick={reset}>Вернуть демонстрационный пример</button>
    </div>
  )
}
