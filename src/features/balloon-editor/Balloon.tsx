import {
  type MapMarker,
  type Typography,
  type BalloonAppearance,
  type BalloonContent,
  paint,
} from '../../entities/map/model'
import { Choices, ColorPicker, Range, Ink, Toggle } from '../../shared/ui/Fields'
import { ImageUploader, https, PictureView } from '../../shared/ui/ImageUploader'
import { X } from 'lucide-react'
function TextOptions({
  title,
  value,
  onChange,
}: {
  title: string
  value: Typography
  onChange: (v: Typography) => void
}) {
  return (
    <details>
      <summary>{title}</summary>
      <div className="stack mt-3">
        <Range
          label="Размер"
          min={10}
          max={40}
          value={value.size}
          onChange={(size) => onChange({ ...value, size })}
        />
        <Choices
          value={value.weight}
          options={[
            [400, 'Обычный'],
            [600, 'Средний'],
            [750, 'Жирный'],
          ]}
          onChange={(weight) => onChange({ ...value, weight })}
        />
        <Choices
          value={value.align}
          options={[
            ['left', 'Слева'],
            ['center', 'Центр'],
            ['right', 'Справа'],
          ]}
          onChange={(align) => onChange({ ...value, align })}
        />
        <Ink
          label="Цвет текста"
          value={value.color}
          onChange={(color) => onChange({ ...value, color })}
        />
      </div>
    </details>
  )
}
export function BalloonEditor({
  marker: m,
  change,
}: {
  marker: MapMarker
  change: (v: Partial<MapMarker>) => void
}) {
  const { balloon: b, content: c } = m
  function style(p: Partial<BalloonAppearance>) {
    change({ balloon: { ...b, ...p } })
  }
  function text(p: Partial<BalloonContent>) {
    change({ content: { ...c, ...p } })
  }
  function button(p: Partial<typeof b.button>) {
    style({ button: { ...b.button, ...p } })
  }
  return (
    <div className="stack">
      <h3>Карточка площадки</h3>
      <label>
        Название
        <input value={c.title} onChange={(e) => text({ title: e.target.value })} />
      </label>
      <Toggle
        label="Показывать балун"
        value={m.enabled}
        onChange={(enabled) => change({ enabled })}
      />
      {m.enabled && (
        <>
          <label>
            Описание
            <textarea
              rows={3}
              value={c.description}
              onChange={(e) => text({ description: e.target.value })}
            />
          </label>
          <ImageUploader
            label="Обложка карточки"
            value={c.cover}
            onChange={(cover) => text({ cover })}
          />
          {c.cover && (
            <label>
              Описание обложки
              <input value={c.alt} onChange={(e) => text({ alt: e.target.value })} />
            </label>
          )}
          <ColorPicker label="Фон" gradient value={b.fill} onChange={(fill) => style({ fill })} />
          <details>
            <summary>Форма и рамка</summary>
            <div className="stack mt-3">
              <Range
                label="Радиус"
                max={48}
                value={b.radius}
                onChange={(radius) => style({ radius })}
              />
              <Range
                label="Толщина"
                max={10}
                value={b.width}
                onChange={(width) => style({ width })}
              />
              <Ink label="Рамка" value={b.line} onChange={(line) => style({ line })} />
            </div>
          </details>
          <TextOptions
            title="Заголовок"
            value={b.heading}
            onChange={(heading) => style({ heading })}
          />
          <TextOptions title="Основной текст" value={b.body} onChange={(body) => style({ body })} />
          <details>
            <summary>Кнопка действия</summary>
            <div className="stack mt-3">
              <label>
                Подпись
                <input value={c.cta} onChange={(e) => text({ cta: e.target.value })} />
              </label>
              <label>
                Ссылка
                <input type="url" value={c.url} onChange={(e) => text({ url: e.target.value })} />
              </label>
              {c.cta && !https(c.url) && <small>Кнопка появится после ввода HTTPS-ссылки</small>}
              <Ink
                label="Цвет кнопки"
                value={b.button.color}
                onChange={(color) => button({ color })}
              />
              <Range
                label="Размер текста"
                min={12}
                max={24}
                value={b.button.size}
                onChange={(size) => button({ size })}
              />
              <Range
                label="Скругление"
                max={36}
                value={b.button.rounded}
                onChange={(rounded) => button({ rounded })}
              />
              <Toggle
                label="Контурная"
                value={b.button.outline}
                onChange={(outline) => button({ outline })}
              />
            </div>
          </details>
        </>
      )}
    </div>
  )
}
function typeStyle(t: Typography) {
  return { fontSize: t.size, fontWeight: t.weight, color: paint(t.color), textAlign: t.align }
}
export function Card({ marker, close }: { marker: MapMarker; close: () => void }) {
  const { content: c, balloon: b } = marker
  const accent = paint(b.button.color)
  return (
    <article
      className="card"
      style={{
        background: paint(b.fill),
        borderRadius: b.radius,
        border: b.width + 'px solid ' + paint(b.line),
      }}
    >
      <button className="close" aria-label="Закрыть карточку" onClick={close}>
        <X />
      </button>
      {c.cover && <PictureView value={c.cover} alt={c.alt} />}
      <div className="p-4">
        <h3 className={c.cover ? '' : 'pr-7'} style={typeStyle(b.heading)}>
          {c.title}
        </h3>
        <p className="mt-1 whitespace-pre-line" style={typeStyle(b.body)}>
          {c.description}
        </p>
        {c.cta && https(c.url) && (
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={c.url}
            style={{
              fontSize: b.button.size,
              borderRadius: b.button.rounded,
              border: '1px solid ' + accent,
              color: b.button.outline ? accent : '#fff',
              background: b.button.outline ? 'transparent' : accent,
            }}
          >
            {c.cta}
          </a>
        )}
      </div>
    </article>
  )
}
