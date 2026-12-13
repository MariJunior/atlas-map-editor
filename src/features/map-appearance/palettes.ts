import type { Customization } from '@yandex/ymaps3-types'
import type { MapAppearance } from '../../entities/map/model'
export const palettes = [
  ['Бумага', 'f3efe6', 'e6dfd4', 'fffefc', 'a0d8ed', 'c9e6bb', '797769'],
  ['Сирень', 'edeafa', 'dcd6f1', 'fdfbff', 'aca5ed', 'ceddcb', '706b88'],
  ['Мята', 'e5f1ed', 'd2e6df', 'fafffd', '80ccce', 'b8e3c2', '507872'],
  ['Графит', 'ebebed', 'dddde0', 'ffffff', 'bec6d2', 'd1d9d4', '757682'],
  ['Апельсин', 'fff0d6', 'ffdbb0', 'fffaf1', 'ff9952', 'e1e6af', '8a5329'],
  ['Хвоя', 'e9f2da', 'cfe1bc', 'fbfff8', '65b7a4', '9dd09f', '426c52'],
  ['Кобальт', 'e7effe', 'cddaf8', 'fcfdff', '6898ef', 'b3dfdb', '415f9d'],
  ['Роза', 'fff1f4', 'f3dbe0', 'fffafb', 'e394b6', 'dbdfbf', '88576d'],
  ['Лимон', 'fff9da', 'f4eab7', 'fffef6', 'f3c536', 'd8e6ab', '736431'],
  ['Лагуна', 'dff7fb', 'bce8ef', 'f8ffff', '42b7d6', 'b0e8d0', '346a7c'],
  ['Терракота', 'f8e9df', 'e8cbbb', 'fffaf6', 'cf7056', 'ced5b9', '855140'],
  ['Черника', 'e6e5f6', 'cbc8ee', 'f7f5ff', '8171bf', 'bfc9ea', '4f477d'],
]
export function swatches(index: number, night: boolean) {
  return palettes[index].slice(1).map((hex, i) => {
    if (!night) return '#' + hex
    return (
      '#' +
      hex
        .match(/../g)!
        .map((part, k) =>
          Math.round(
            parseInt(part, 16) * [0.13, 0.19, 0.28, 0.48, 0.29, 0.45][i] + (i === 5 ? 147 : k * 6),
          )
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
    )
  })
}
export function customize(a: MapAppearance): Customization {
  const [land, building, road, water, park, text] = swatches(a.theme, a.night)
  const shapes: [string[], string][] = [
    [['land', 'urban_area'], land],
    [['building'], building],
    [['road', 'path'], road],
    [['water'], water],
    [['park', 'vegetation'], park],
  ]
  const hidden = [
    ...(a.labels ? [] : ['road', 'district', 'address']),
    ...(a.transport ? [] : ['transit']),
    ...(a.poi ? [] : ['poi']),
  ]
  return [
    ...shapes.map(([any, color]) => ({
      tags: { any },
      elements: 'geometry.fill' as const,
      stylers: { color },
    })),
    { elements: 'label.text.fill', stylers: { color: text } },
    ...(hidden.length
      ? [
          {
            tags: { any: hidden },
            elements: 'label' as const,
            stylers: { visibility: 'off' as const },
          },
        ]
      : []),
  ]
}
