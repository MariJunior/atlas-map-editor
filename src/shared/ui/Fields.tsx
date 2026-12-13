import { useState, type ReactNode } from 'react'
import { color, paint, type ColorValue, type Fill } from '../../entities/map/model'
import { Plus, Trash2 } from 'lucide-react'
export function Range({
  label,
  value,
  min = 0,
  max = 100,
  onChange,
}: {
  label: string
  value: number
  min?: number
  max?: number
  onChange: (v: number) => void
}) {
  return (
    <label>
      {label}
      <span className="row">
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
        />
        <input
          aria-label={label + ' числом'}
          type="number"
          min={min}
          max={max}
          key={value}
          defaultValue={value}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
          onBlur={(e) => {
            const n = Math.min(max, Math.max(min, Math.round(Number(e.target.value))))
            e.target.value = String(n)
            onChange(n)
          }}
        />
      </span>
    </label>
  )
}
export function Choices<T extends string | number>({
  options,
  value,
  onChange,
}: {
  options: [T, ReactNode][]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="row choices">
      {options.map(([key, label]) => (
        <button key={key} aria-pressed={key === value} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  )
}
export function Toggle({
  label,
  value,
  onChange,
}: {
  label: string
  value: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="row between">
      {label}
      <input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />
    </label>
  )
}
const presets = [
  '603de2',
  'e34c2d',
  '007963',
  '2661cf',
  'b33174',
  '26263b',
  'fb923c',
  'facb19',
  '88c810',
  '1fb5c7',
  'a477ff',
  'ff78ae',
]
function Solid({ value, onChange }: { value: ColorValue; onChange: (v: ColorValue) => void }) {
  return (
    <>
      <div className="row">
        <input
          type="color"
          aria-label="Выбрать цвет"
          value={value.hex}
          onChange={(e) => onChange({ ...value, hex: e.target.value })}
        />
        <input
          key={value.hex}
          aria-label="HEX"
          defaultValue={value.hex}
          onBlur={(e) => {
            if (/^#[0-9a-f]{6}$/i.test(e.target.value)) onChange({ ...value, hex: e.target.value })
            else e.target.value = value.hex
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') e.currentTarget.blur()
          }}
        />
      </div>
      <div className="row">
        {['R', 'G', 'B'].map((name, i) => {
          const start = i * 2 + 1
          return (
            <label className="row" key={name}>
              {name}
              <input
                type="number"
                min={0}
                max={255}
                value={parseInt(value.hex.slice(start, start + 2), 16)}
                onChange={(e) => {
                  const rgb = Math.round(Math.max(0, Math.min(255, +e.target.value)))
                    .toString(16)
                    .padStart(2, '0')
                  onChange({
                    ...value,
                    hex: value.hex.slice(0, start) + rgb + value.hex.slice(start + 2),
                  })
                }}
              />
            </label>
          )
        })}
      </div>
      <Range
        label="Непрозрачность, %"
        value={value.alpha}
        onChange={(alpha) => onChange({ ...value, alpha })}
      />
    </>
  )
}
function saved(): Fill[] {
  try {
    return JSON.parse(localStorage.getItem('atlas-colors') || '[]')
  } catch {
    return []
  }
}
export function ColorPicker({
  label,
  value,
  onChange,
  gradient = false,
  quick = false,
}: {
  label: string
  value: Fill
  onChange: (v: Fill) => void
  gradient?: boolean
  quick?: boolean
}) {
  const [library, setLibrary] = useState(saved),
    [error, setError] = useState(false)
  const solid = 'hex' in value ? value : value.stops[0].color
  return (
    <div className="stack">
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) setLibrary(saved())
        }}
      >
        <summary className="row between">
          {label}
          <span className="row text-accent">
            <i className="swatch" style={{ background: paint(value) }} />
            {'hex' in value ? value.hex.toUpperCase() : 'Градиент'}
          </span>
        </summary>
        <div className="stack mt-3">
          {gradient && (
            <Choices
              value={'hex' in value ? 'solid' : value.kind}
              options={[
                ['solid', 'Цвет'],
                ['linear', 'Линия'],
                ['radial', 'Радиус'],
              ]}
              onChange={(kind) =>
                onChange(
                  kind === 'solid'
                    ? solid
                    : {
                        kind,
                        angle: 'angle' in value ? value.angle : 90,
                        stops:
                          'stops' in value
                            ? value.stops
                            : [
                                { at: 0, color: solid },
                                { at: 100, color: color('#ff94ca') },
                              ],
                      },
                )
              }
            />
          )}
          {'hex' in value ? (
            <Solid value={value} onChange={onChange} />
          ) : (
            <>
              {value.kind === 'linear' && (
                <Range
                  label="Угол"
                  max={360}
                  value={value.angle}
                  onChange={(angle) => onChange({ ...value, angle })}
                />
              )}
              <div className="h-6 rounded-lg" style={{ background: paint(value) }} />
              {value.stops.map((stop, i) => {
                const patch = (part: Partial<typeof stop>) =>
                  onChange({
                    ...value,
                    stops: value.stops.map((s, j) => (i === j ? { ...s, ...part } : s)),
                  })
                return (
                  <details key={i}>
                    <summary>
                      Точка {i + 1} · {stop.at}%
                    </summary>
                    <Solid value={stop.color} onChange={(color) => patch({ color })} />
                    <Range label="Позиция" value={stop.at} onChange={(at) => patch({ at })} />
                    <button
                      disabled={value.stops.length <= 2}
                      onClick={() =>
                        onChange({ ...value, stops: value.stops.filter((_, j) => i !== j) })
                      }
                    >
                      <Trash2 />
                      Удалить точку
                    </button>
                  </details>
                )
              })}
              <button
                onClick={() =>
                  onChange({
                    ...value,
                    stops: [...value.stops, { at: 50, color: color('#ffb14b') }],
                  })
                }
              >
                <Plus />
                Добавить точку
              </button>
            </>
          )}
          <button
            className="soft"
            onClick={() => {
              const next = [value, ...saved().filter((v) => paint(v) !== paint(value))].slice(0, 24)
              try {
                localStorage.setItem('atlas-colors', JSON.stringify(next))
                setLibrary(next)
              } catch {
                setError(true)
              }
            }}
          >
            Сохранить в палитру
          </button>
          {error && <small>Хранилище недоступно</small>}
          <div className="chips">
            {library
              .filter((v) => gradient || 'hex' in v)
              .map((fill) => (
                <button
                  key={paint(fill)}
                  aria-label={'Применить ' + paint(fill)}
                  className="swatch"
                  style={{ background: paint(fill) }}
                  onClick={() => onChange(fill)}
                />
              ))}
          </div>
        </div>
      </details>
      {quick && (
        <div className="chips">
          {presets.map((hex) => (
            <button
              key={hex}
              aria-label={'Цвет #' + hex}
              aria-pressed={'hex' in value && value.hex === '#' + hex}
              className="swatch"
              style={{ background: '#' + hex }}
              onClick={() => onChange(color('#' + hex))}
            />
          ))}
        </div>
      )}
    </div>
  )
}
export function Ink({
  label,
  value,
  onChange,
}: {
  label: string
  value: ColorValue
  onChange: (v: ColorValue) => void
}) {
  return (
    <ColorPicker
      label={label}
      value={value}
      onChange={(v) => {
        if ('hex' in v) onChange(v)
      }}
    />
  )
}
