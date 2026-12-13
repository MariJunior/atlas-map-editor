import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  Map,
  MapPin,
  MapPinPlus,
  Eye,
  Pencil,
  Undo2,
  Redo2,
  Layers,
  Move,
  Trash2,
  Copy,
  Maximize,
  Minimize,
  Plus,
  Minus,
  LocateFixed,
  Info,
  ChevronRight,
  Crosshair,
} from 'lucide-react'
import { useDocument } from '../../app/history'
import {
  example,
  marker,
  occupied,
  origin,
  type MapMarker,
  type Position,
  type MapViewport,
} from '../../entities/map/model'
import { Canvas, type Camera } from '../../integrations/yandex-maps/Canvas'
import { Search } from '../place-search/Search'
import { Pin } from '../preview/Pin'
import { MarkerEditor, SymbolView } from '../marker-editor/Marker'
import { BalloonEditor } from '../balloon-editor/Balloon'
import { Settings } from '../map-viewport/Settings'
type Placement = { item: MapMarker; move: boolean }
const home = (v: MapViewport): Camera => ({ center: v.center ?? origin, zoom: v.zoom })
const media = window.matchMedia('(max-width: 760px), (max-height: 500px) and (pointer:coarse)')
export function Editor({ status, enableStorage }: { status: string; enableStorage: () => void }) {
  const { doc, state, patch, dispatch } = useDocument()
  const [selected, select] = useState(doc.markers[0]?.id),
    [opened, open] = useState<string | undefined>(selected)
  const current = doc.markers.find((m) => m.id === selected)
  const [mapTab, settings] = useState(false),
    [preview, view] = useState(false),
    [full, fullscreen] = useState(false)
  const [placing, stage] = useState<Placement>(),
    [warning, warn] = useState('')
  const [target, go] = useState(() => home(doc.start)),
    [camera, track] = useState(target)
  const [host, setHost] = useState<HTMLElement | null>(null),
    [mobile, setMobile] = useState(media.matches)
  const editorCamera = useRef(camera),
    latest = useRef(camera),
    frame = useRef(0)
  const search = useRef<HTMLDivElement>(null)
  const visible = placing
    ? [...doc.markers.filter((m) => m.id !== placing.item.id), placing.item]
    : doc.markers
  function navigate(next: Camera) {
    latest.current = next
    track(next)
    go(next)
  }
  function zoom(zoom: number) {
    navigate({ ...latest.current, zoom: Math.min(20, Math.max(2, zoom)) })
  }
  function sync(next: Camera) {
    const old = latest.current
    if (
      Math.abs(old.center.lat - next.center.lat) < 1e-7 &&
      Math.abs(old.center.lon - next.center.lon) < 1e-7
    )
      next.center = old.center
    latest.current = next
    if (!mapTab || preview || full) return
    if (!frame.current)
      frame.current = requestAnimationFrame(() => {
        track(latest.current)
        frame.current = 0
      })
  }
  function toggleFull() {
    if (!full) {
      window.history.pushState({ atlas: true }, '')
      fullscreen(true)
    } else {
      fullscreen(false)
      if (window.history.state?.atlas) window.history.back()
    }
  }
  useEffect(() => {
    const resize = () => setMobile(media.matches)
    const back = () => fullscreen(false)
    media.addEventListener('change', resize)
    window.addEventListener('popstate', back)
    return () => {
      media.removeEventListener('change', resize)
      window.removeEventListener('popstate', back)
      cancelAnimationFrame(frame.current)
    }
  }, [])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (placing) {
          stage(undefined)
          warn('')
        } else if (full) {
          fullscreen(false)
          if (window.history.state?.atlas) window.history.back()
        } else open(undefined)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [placing, full])
  function focus(m: MapMarker) {
    select(m.id)
    open(m.id)
    settings(false)
    warn('')
    if (m.position) navigate({ center: m.position, zoom: latest.current.zoom })
    else begin(m, true)
  }
  function update(value: Partial<MapMarker>) {
    if (!current) return
    const id = current.id
    dispatch({
      type: 'edit',
      change: (d) => ({
        ...d,
        markers: d.markers.map((m) => (m.id === id ? { ...m, ...value } : m)),
      }),
    })
    open(id)
  }
  function begin(item = marker(crypto.randomUUID(), null), move = false) {
    stage({ item, move })
    open(undefined)
    warn('')
    settings(false)
  }
  function position(point: Position, item = placing?.item ?? current) {
    const moving = placing?.move ?? !!item
    const next = item ?? marker(crypto.randomUUID(), null)
    warn(occupied(doc, point, next.id) ? 'Здесь уже есть площадка' : '')
    stage({ item: { ...next, position: point }, move: moving })
    open(undefined)
  }
  function commit() {
    const item = placing?.item
    if (!item?.position || occupied(doc, item.position, item.id)) return
    patch({
      markers: placing?.move
        ? doc.markers.map((m) => (m.id === item.id ? item : m))
        : [...doc.markers, item],
    })
    select(item.id)
    open(item.id)
    stage(undefined)
    warn('')
  }
  function cancel() {
    stage(undefined)
    warn('')
  }
  function switchView() {
    if (!preview) editorCamera.current = latest.current
    navigate(preview ? editorCamera.current : home(doc.start))
    view(!preview)
    open(undefined)
    warn('')
  }
  function tab(map: boolean) {
    track(latest.current)
    settings(map)
    open(undefined)
    cancel()
  }
  function reset() {
    if (!window.confirm('Заменить текущий черновик демонстрационным примером?')) return
    const value = example()
    dispatch({ type: 'reset', value })
    enableStorage()
    select('print')
    tab(false)
    navigate(home(value.start))
  }
  function time(type: 'undo' | 'redo') {
    const next = type === 'undo' ? state.past.at(-1) : state.future[0]
    if (next && next.start !== doc.start) navigate(home(next.start))
    if (next && !next.markers.some((m) => m.id === selected)) select(next.markers[0]?.id)
    dispatch({ type })
    open(next?.markers.some((m) => m.id === selected) ? selected : undefined)
    warn('')
  }
  const goal = mapTab
    ? 'Найти центр карты'
    : (placing && !placing.move) || !current
      ? 'Добавить площадку'
      : 'Перенести метку'
  return (
    <>
      <div className={'editor ' + (preview ? 'preview' : '')} inert={full}>
        <header>
          <b className="brand">
            <Map />
            Атлас
          </b>
          <span className="festival">Ночь мастерских</span>
          <div className="row ml-auto">
            {!preview && (
              <>
                <button
                  aria-label="Отменить действие"
                  disabled={!!placing || !state.past.length}
                  onClick={() => time('undo')}
                >
                  <Undo2 />
                </button>
                <button
                  aria-label="Повторить действие"
                  disabled={!!placing || !state.future.length}
                  onClick={() => time('redo')}
                >
                  <Redo2 />
                </button>
              </>
            )}
            <button className="primary" disabled={!!placing} onClick={switchView}>
              {preview ? (
                <>
                  <Pencil />
                  Редактировать
                </>
              ) : (
                <>
                  <Eye />
                  Просмотр
                </>
              )}
            </button>
          </div>
        </header>
        {!preview && (
          <aside>
            <nav>
              <button aria-pressed={!mapTab} onClick={() => tab(false)}>
                <MapPin />
                Метки
              </button>
              <button aria-pressed={mapTab} onClick={() => tab(true)}>
                <Layers />
                Карта
              </button>
            </nav>
            <section key={String(mapTab)} className="panel">
              {mapTab ? (
                <Settings
                  camera={camera}
                  zoom={zoom}
                  locate={() => search.current?.querySelector('input')?.focus()}
                  save={() => {
                    patch({ start: latest.current })
                    warn('Начальный вид сохранён для просмотра')
                  }}
                  reset={reset}
                />
              ) : (
                <>
                  <div className="row between">
                    <h2>Площадки · {doc.markers.length}</h2>
                    <button className="soft" disabled={!!placing} onClick={() => begin()}>
                      <Plus />
                      Добавить
                    </button>
                  </div>
                  <div className="venues">
                    {doc.markers.map((m) => (
                      <button
                        key={m.id}
                        disabled={!!placing}
                        aria-pressed={selected === m.id}
                        onClick={() => focus(m)}
                      >
                        <SymbolView style={m.style} mini />
                        <span className="truncate">
                          {m.content.title || 'Без названия'}
                          {!m.position && ' · уточнить'}
                        </span>
                        <ChevronRight className="ml-auto" />
                      </button>
                    ))}
                  </div>
                  {placing ? (
                    <p>Выберите точку на карте или введите адрес и подтвердите положение.</p>
                  ) : (
                    current && (
                      <div className="stack" key={current.id}>
                        <hr />
                        <div className="row between">
                          <h3>Оформление метки</h3>
                          <button className="link" onClick={() => begin(current, true)}>
                            <Move />
                            Перенести
                          </button>
                          <button
                            aria-label="Удалить площадку"
                            onClick={() => {
                              const markers = doc.markers.filter((m) => m !== current)
                              patch({ markers })
                              select(markers[0]?.id)
                              open(undefined)
                            }}
                          >
                            <Trash2 />
                          </button>
                        </div>
                        <small>
                          {current.position
                            ? [
                                current.position.lat.toFixed(5),
                                current.position.lon.toFixed(5),
                              ].join(', ')
                            : 'Уточните положение'}
                          {current.position &&
                            ['map', 'provider'].includes(current.position.source) &&
                            ' · до перезагрузки'}
                        </small>
                        <MarkerEditor
                          style={current.style}
                          onChange={(style) => update({ style })}
                        />
                        <button
                          className="soft"
                          onClick={() =>
                            begin({
                              ...current,
                              id: crypto.randomUUID(),
                              position: null,
                              content: {
                                ...current.content,
                                title: current.content.title + ' · копия',
                              },
                            })
                          }
                        >
                          <Copy />
                          Дублировать на карте
                        </button>
                        <select
                          aria-label="Скопировать оформление"
                          value=""
                          onChange={(e) => {
                            const source = doc.markers.find((m) => m.id === e.target.value)
                            if (source) update({ style: source.style, balloon: source.balloon })
                          }}
                        >
                          <option value="">Скопировать оформление из…</option>
                          {doc.markers
                            .filter((m) => m.id !== selected)
                            .map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.content.title}
                              </option>
                            ))}
                        </select>
                        <hr />
                        <BalloonEditor marker={current} change={update} />
                      </div>
                    )
                  )}
                </>
              )}
            </section>
            <footer>
              <Info />
              {status}
            </footer>
          </aside>
        )}
      </div>
      {createPortal(
        <main
          className={'canvas ' + (full ? 'full ' : '') + (preview ? 'guest' : '')}
          ref={setHost}
          aria-label="Карта фестиваля"
        >
          <Canvas
            placingId={placing?.item.id}
            target={target}
            appearance={doc.appearance}
            active={opened}
            markers={visible}
            full={full}
            editable={!preview && !mapTab && !full}
            onCamera={sync}
            onClick={(p) => {
              if (placing) position(p)
              else open(undefined)
            }}
            onDrop={(m, p) => {
              if (!placing || placing.item.id === m.id) {
                select(m.id)
                position(p, m)
              }
            }}
            render={(m) => (
              <Pin
                m={m}
                mobile={mobile}
                host={host}
                open={m.id === opened}
                close={() => open(undefined)}
                select={() => {
                  if (!placing) {
                    if (!preview && !full) select(m.id)
                    open(opened === m.id ? undefined : m.id)
                  }
                }}
              />
            )}
          />
          {!preview && !full && (
            <div ref={search}>
              <Search
                key={goal + selected + placing?.item.id}
                goal={goal}
                onPick={(point) => {
                  navigate({ center: point, zoom: latest.current.zoom })
                  if (!mapTab) position(point)
                }}
              />
            </div>
          )}
          {mapTab && !preview && !full && <Crosshair className="cross" />}
          <div className="top-controls row">
            {!placing && !preview && !full && (
              <button className="surface" aria-label="Слои" onClick={() => tab(!mapTab)}>
                <Layers />
              </button>
            )}
            {!placing && (doc.fullscreen || full) && (
              <button
                aria-label={full ? 'Выйти из полного экрана' : 'На весь экран'}
                className="surface"
                onClick={toggleFull}
              >
                {full ? <Minimize /> : <Maximize />}
              </button>
            )}
          </div>
          <div className="zoom surface">
            <button aria-label="Приблизить" onClick={() => zoom(latest.current.zoom + 1)}>
              <Plus />
            </button>
            <button aria-label="Отдалить" onClick={() => zoom(latest.current.zoom - 1)}>
              <Minus />
            </button>
            <button aria-label="Начальный вид" onClick={() => navigate(home(doc.start))}>
              <LocateFixed />
            </button>
          </div>
          {placing ? (
            <div className="place surface">
              <small>
                {warning || (placing.item.position ? 'Уточните положение' : 'Укажите точку')}
              </small>
              <button onClick={cancel}>Отмена</button>
              <button
                className="primary"
                disabled={!placing.item.position || !!warning}
                onClick={commit}
              >
                Сохранить
              </button>
            </div>
          ) : (
            !preview &&
            !full &&
            !mapTab && (
              <button className="place surface link" onClick={() => begin()}>
                <MapPinPlus />
                Поставить метку
              </button>
            )
          )}
          {warning && !placing && (
            <button className="surface place" onClick={() => warn('')}>
              {warning} ×
            </button>
          )}
        </main>,
        document.body,
      )}
    </>
  )
}
