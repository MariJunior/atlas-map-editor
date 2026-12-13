import { useRef, useState } from 'react'
import {
  autoUpdate,
  flip,
  FloatingPortal,
  hide,
  offset,
  shift,
  size,
  useFloating,
} from '@floating-ui/react'
import type { MapMarker } from '../../entities/map/model'
import { SymbolView } from '../marker-editor/Marker'
import { Card } from '../balloon-editor/Balloon'
export function Pin({
  m,
  open,
  select,
  close,
  host,
  mobile,
}: {
  m: MapMarker
  open: boolean
  select: () => void
  close: () => void
  host: HTMLElement | null
  mobile: boolean
}) {
  const [expanded, expand] = useState(false),
    start = useRef(0)
  const boundary = host ?? undefined
  const padding = { top: 64, bottom: 56, right: 54, left: 10 }
  const { refs, floatingStyles, middlewareData } = useFloating({
    open,
    placement: 'top',
    whileElementsMounted: (a, b, update) => autoUpdate(a, b, update, { animationFrame: true }),
    middleware: [
      offset(12),
      flip({ boundary, padding }),
      shift({ boundary, padding }),
      size({
        boundary,
        padding,
        apply({ availableHeight, elements }) {
          elements.floating.style.maxHeight = Math.max(100, availableHeight) + 'px'
        },
      }),
      hide({ boundary }),
    ],
  })
  return (
    <>
      <button
        className="pin-button"
        ref={refs.setReference}
        aria-label={'Метка ' + m.content.title}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation()
          select()
        }}
      >
        <SymbolView style={m.style} />
        {!open && <span className="hint">{m.content.title}</span>}
      </button>
      {host && open && m.enabled && (
        <FloatingPortal root={host}>
          <section
            aria-label="Карточка"
            className={mobile ? 'sheet ' + (expanded ? 'expanded' : '') : 'popover'}
            style={
              mobile
                ? undefined
                : {
                    ...floatingStyles,
                    visibility: middlewareData.hide?.referenceHidden ? 'hidden' : 'visible',
                  }
            }
            ref={mobile ? undefined : refs.setFloating}
            onClick={(e) => e.stopPropagation()}
          >
            {mobile && (
              <button
                className="handle"
                aria-label="Изменить высоту"
                onPointerDown={(e) => {
                  start.current = e.clientY
                  e.currentTarget.setPointerCapture(e.pointerId)
                }}
                onPointerUp={(e) => {
                  const delta = e.clientY - start.current
                  if (delta > 55 && !expanded) close()
                  else expand(delta < -15 || (Math.abs(delta) < 15 && !expanded))
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') expand(!expanded)
                }}
              />
            )}
            <Card marker={m} close={close} />
          </section>
        </FloatingPortal>
      )}
    </>
  )
}
