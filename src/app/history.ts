import { createContext, useContext } from 'react'
import { example, type MapDocument } from '../entities/map/model'
export type History = {
  past: MapDocument[]
  present: MapDocument
  future: MapDocument[]
  group?: string
}
type Action =
  | { type: 'edit'; change: (d: MapDocument) => MapDocument; group?: string }
  | { type: 'reset'; value: MapDocument }
  | { type: 'undo' | 'redo' }
export function initial(present = example()): History {
  return { past: [], present, future: [] }
}
export function reducer(state: History, action: Action): History {
  const { past, present, future } = state
  switch (action.type) {
    case 'reset':
      return initial(action.value)
    case 'undo':
      return past.length
        ? { past: past.slice(0, -1), present: past.at(-1)!, future: [present, ...future] }
        : state
    case 'redo':
      return future.length
        ? { past: [...past, present], present: future[0], future: future.slice(1) }
        : state
    case 'edit':
      return {
        past: action.group && action.group === state.group ? past : [...past.slice(-49), present],
        present: action.change(present),
        future: [],
        group: action.group,
      }
  }
}
export const State = createContext<History>(initial())
export const Actions = createContext<React.Dispatch<Action>>(() => {})
export function useDocument() {
  const state = useContext(State),
    dispatch = useContext(Actions)
  function patch(value: Partial<MapDocument>, group?: string) {
    dispatch({ type: 'edit', change: (d) => ({ ...d, ...value }), group })
  }
  return { doc: state.present, state, patch, dispatch }
}
