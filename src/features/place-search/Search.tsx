import { useEffect, useRef, useState } from 'react'
import { useFloating, offset, flip, shift, autoUpdate, size } from '@floating-ui/react'
import { Search as Lens, ArrowLeftRight, X } from 'lucide-react'
import { parseCoordinates, type Position } from '../../entities/map/model'
type Result = { title: string; subtitle: string; uri?: string; lat?: number; lon?: number }
const errors: Record<number, string> = {
  403: 'Проверьте доступ к API',
  429: 'Лимит запросов исчерпан',
  503: 'Нужен ключ поискового API',
  504: 'Истекло время ожидания',
}
export function Search({ goal, onPick }: { goal: string; onPick: (point: Position) => void }) {
  const [query, setQuery] = useState(''),
    [swap, setSwap] = useState(false),
    [items, setItems] = useState<Result[]>([]),
    [message, status] = useState(''),
    [index, select] = useState(-1),
    [open, show] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const task = useRef<AbortController | null>(null)
  const coordinateLike = /^[\s+\d.,-]+$/.test(query)
  const point = parseCoordinates(query, swap)
  const { refs, floatingStyles } = useFloating({
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [
      offset(6),
      flip(),
      shift(),
      size({
        apply({ rects, availableHeight, elements }) {
          Object.assign(elements.floating.style, {
            width: rects.reference.width + 'px',
            maxHeight: Math.max(90, availableHeight - 12) + 'px',
          })
        },
      }),
    ],
  })
  function clear() {
    clearTimeout(timer.current)
    task.current?.abort()
    show(false)
    setQuery('')
    setItems([])
    status('')
    select(-1)
  }
  function pick(p: Position) {
    clear()
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
    onPick(p)
  }
  async function request(kind: 'suggest' | 'geocode', item?: Result) {
    task.current?.abort()
    const controller = new AbortController()
    task.current = controller
    const signal = controller.signal
    status('Ищем…')
    select(-1)
    setItems([])
    try {
      const response = await fetch('/api/' + kind, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: item ? [item.title, item.subtitle].join(' ').trim() : query,
          uri: item?.uri,
        }),
        signal,
      })
      if (!response.ok) throw Error(errors[response.status] ?? 'Поиск временно недоступен')
      const rows: Result[] = await response.json()
      if (signal.aborted) return
      if (kind === 'geocode' && rows.length === 1) {
        choose(rows[0])
        return
      }
      setItems(rows)
      status(rows.length ? '' : 'Ничего не найдено')
    } catch (error) {
      if (!signal.aborted)
        status(
          error instanceof TypeError ? 'Проверьте подключение к сети' : (error as Error).message,
        )
    }
  }
  function choose(item?: Result) {
    clearTimeout(timer.current)
    if (point) return pick(point)
    if (coordinateLike || !query.trim()) return
    if (item?.lat != null && item.lon != null)
      return pick({ lat: item.lat, lon: item.lon, source: 'provider' })
    void request('geocode', item)
  }
  useEffect(() => {
    if (!open || coordinateLike || query.trim().length < 3) return
    timer.current = setTimeout(() => void request('suggest'), 400)
    return () => {
      clearTimeout(timer.current)
      task.current?.abort()
    }
    // The query and the visible search session define the lifetime of a suggestion request.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, open, coordinateLike])
  useEffect(() => () => task.current?.abort(), [])
  return (
    <div
      className="search"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          show(false)
          task.current?.abort()
        }
      }}
    >
      <div className="row surface" ref={refs.setReference}>
        <Lens size={19} />
        <input
          aria-label="Адрес или координаты"
          placeholder="Адрес или координаты"
          role="combobox"
          aria-expanded={open}
          aria-controls="places"
          aria-activedescendant={index >= 0 ? 'result-' + index : undefined}
          value={query}
          onFocus={() => show(true)}
          onChange={(e) => {
            clear()
            setQuery(e.target.value)
            show(true)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.stopPropagation()
              clear()
            }
            if (e.key === 'Enter') {
              e.preventDefault()
              choose(items[index])
            }
            if (items.length && ['ArrowUp', 'ArrowDown'].includes(e.key)) {
              e.preventDefault()
              select(
                (index + (e.key === 'ArrowDown' ? 1 : index < 0 ? 0 : -1) + items.length) %
                  items.length,
              )
            }
          }}
        />
        {query && (
          <button aria-label="Очистить" onClick={clear}>
            <X />
          </button>
        )}
      </div>
      {open && (
        <div
          className="surface results"
          style={floatingStyles}
          ref={refs.setFloating}
          onMouseDown={(e) => e.preventDefault()}
        >
          <strong>{goal}</strong>
          {coordinateLike ? (
            <>
              <button onClick={() => setSwap(!swap)}>
                <ArrowLeftRight />
                {swap ? 'Долгота, широта' : 'Широта, долгота'}
              </button>
              <button disabled={!point} onClick={() => choose()}>
                {point ? 'Выбрать ' + point.lat + ', ' + point.lon : 'Проверьте координаты'}
              </button>
            </>
          ) : (
            <>
              <small role="status">
                {message || (!items.length ? 'Введите адрес или пару координат' : 'Выберите место')}
              </small>
              <div id="places" role="listbox">
                {items.map((item, i) => (
                  <button
                    id={'result-' + i}
                    key={i}
                    role="option"
                    aria-selected={index === i}
                    onClick={() => choose(item)}
                  >
                    {item.title}
                    <small>{item.subtitle}</small>
                  </button>
                ))}
              </div>
              {query.trim() && <button onClick={() => choose()}>Найти по адресу</button>}
            </>
          )}
        </div>
      )}
    </div>
  )
}
