import { useState } from 'react'
import {
  Printer,
  Coffee,
  Music,
  Sun,
  MapPin,
  Camera,
  Mic,
  Guitar,
  Headphones,
  Drama,
  Film,
  Book,
  Palette,
  Brush,
  Scissors,
  Pen,
  Pencil,
  PaintBucket,
  Gift,
  Ticket,
  Star,
  Heart,
  Flower,
  TreePine,
  Bike,
  Bus,
  Car,
  TrainFront,
  Ship,
  Plane,
  Utensils,
  Cake,
  Pizza,
  IceCream,
  Croissant,
  Wine,
  type LucideIcon,
} from 'lucide-react'
import { type MarkerAppearance, paint } from '../../entities/map/model'
import { Choices, ColorPicker, Ink, Toggle } from '../../shared/ui/Fields'
import { ImageUploader, PictureView } from '../../shared/ui/ImageUploader'
const names =
  'Печать Кофе Музыка Солнце Метка Камера Микрофон Гитара Наушники Театр Кино Книга Палитра Кисть Ножницы Перо Карандаш Краска Подарок Билет Звезда Сердце Цветок Парк Велосипед Автобус Машина Поезд Корабль Самолёт Ресторан Торт Пицца Мороженое Круассан Вино'.split(
    ' ',
  )
const groups = ['Основные', 'Сцена', 'Творчество', 'Отдых', 'Транспорт', 'Еда']
const icons: LucideIcon[] = [
  Printer,
  Coffee,
  Music,
  Sun,
  MapPin,
  Camera,
  Mic,
  Guitar,
  Headphones,
  Drama,
  Film,
  Book,
  Palette,
  Brush,
  Scissors,
  Pen,
  Pencil,
  PaintBucket,
  Gift,
  Ticket,
  Star,
  Heart,
  Flower,
  TreePine,
  Bike,
  Bus,
  Car,
  TrainFront,
  Ship,
  Plane,
  Utensils,
  Cake,
  Pizza,
  IceCream,
  Croissant,
  Wine,
]
const keys =
  'printer coffee music sun pin camera mic guitar headphones drama film book palette brush scissors pen pencil paint gift ticket star heart flower tree bike bus car train ship plane food cake pizza ice croissant wine'.split(
    ' ',
  )
export function SymbolView({ style, mini = false }: { style: MarkerAppearance; mini?: boolean }) {
  const Icon = icons[keys.indexOf(style.icon)] ?? MapPin
  const size = mini ? 28 : style.size
  const replace = style.image && style.replace && !mini
  return (
    <span
      className={'symbol ' + (mini ? 'circle' : replace ? 'custom' : style.shape)}
      style={{
        width: size,
        height: size,
        background: replace ? 'transparent' : paint(style.fill),
        color: paint(style.ink),
      }}
    >
      {style.image ? (
        <PictureView value={style.image} alt="" />
      ) : (
        <Icon style={{ width: size * 0.48, height: size * 0.48 }} />
      )}
    </span>
  )
}
export function MarkerEditor({
  style,
  onChange,
}: {
  style: MarkerAppearance
  onChange: (v: MarkerAppearance) => void
}) {
  const [all, setAll] = useState(false),
    [filter, setFilter] = useState(''),
    [category, setCategory] = useState('')
  const patch = (part: Partial<MarkerAppearance>) => onChange({ ...style, ...part })
  return (
    <div className="stack">
      <ColorPicker
        label="Цвет"
        value={style.fill}
        onChange={(fill) => patch({ fill })}
        gradient
        quick
      />
      <div className="row between">
        Значок
        <button className="link" onClick={() => setAll(!all)}>
          {all ? 'Свернуть' : 'Все 36 ›'}
        </button>
      </div>
      {all && (
        <>
          <input
            aria-label="Найти значок"
            placeholder="Найти значок"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
          <select
            aria-label="Категория"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option value="">Все категории</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </>
      )}
      <div className="grid grid-cols-6 gap-1">
        {icons.map(
          (Icon, i) =>
            (all
              ? (!category || groups[Math.floor(i / 6)] === category) &&
                names[i].toLowerCase().includes(filter.toLowerCase())
              : i < 6) && (
              <button
                aria-label={names[i]}
                key={i}
                aria-pressed={!style.image && keys[i] === style.icon}
                onClick={() => patch({ icon: keys[i], image: undefined })}
              >
                <Icon />
              </button>
            ),
        )}
      </div>
      <Ink label="Цвет значка" value={style.ink} onChange={(ink) => patch({ ink })} />
      <ImageUploader
        label="Загрузить свою метку"
        value={style.image}
        onChange={(image) => patch({ image })}
      />
      {style.image && (
        <Toggle
          label="Вместо всей метки"
          value={style.replace}
          onChange={(replace) => patch({ replace })}
        />
      )}
      <small>Форма</small>
      <Choices
        value={style.shape}
        options={[
          ['pin', 'Капля'],
          ['circle', 'Круг'],
          ['square', 'Квадрат'],
        ]}
        onChange={(shape) => patch({ shape })}
      />
      <small>Размер</small>
      <Choices
        value={style.size}
        options={[
          [34, 'S'],
          [44, 'M'],
          [56, 'L'],
        ]}
        onChange={(size) => patch({ size })}
      />
    </div>
  )
}
