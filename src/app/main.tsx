import { StrictMode, useReducer, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Actions, State, initial, reducer } from './history'
import { restore, save } from '../shared/lib/storage'
import { Editor } from '../features/map-editor/Editor'
import '../shared/styles/main.css'
function App() {
  const [history, dispatch] = useReducer(reducer, undefined, () => initial())
  const [ready, setReady] = useState(false),
    [write, allow] = useState(true),
    [status, message] = useState('Открываем черновик…')
  useEffect(() => {
    let live = true
    restore()
      .then(
        (value) => {
          if (live && value) dispatch({ type: 'reset', value })
        },
        () => {
          if (live) {
            allow(false)
            message('Черновик недоступен. Сохранение отключено')
          }
        },
      )
      .finally(() => {
        if (live) setReady(true)
      })
    return () => {
      live = false
    }
  }, [])
  useEffect(() => {
    if (!ready || !write) return
    let active = true
    const doc = history.present
    const persist = () =>
      void save(doc).then(
        () => {
          if (active)
            message(
              [doc.start.center, ...doc.markers.map((m) => m.position)].some(
                (p) => p?.source === 'provider' || p?.source === 'map',
              )
                ? 'Черновик сохранён без позиций с карты и из поиска'
                : 'Черновик сохранён в этом браузере',
            )
        },
        () => {
          if (active) message('Не удалось сохранить. Проверьте свободное место')
        },
      )
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') persist()
    }
    document.addEventListener('visibilitychange', onVisibility)
    const timer = setTimeout(persist, 180)
    window.addEventListener('pagehide', persist)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisibility)
      clearTimeout(timer)
      window.removeEventListener('pagehide', persist)
    }
  }, [ready, write, history.present])
  return ready ? (
    <State.Provider value={history}>
      <Actions.Provider value={dispatch}>
        <Editor status={status} enableStorage={() => allow(true)} />
      </Actions.Provider>
    </State.Provider>
  ) : (
    <p>{status}</p>
  )
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
