import type { Category } from '../core/models/Catalog'

export interface MarkerSource {
  src: string
  width: number
  height: number
  anchor: [number, number]
}

// Точка обращения: мягкий ореол и компактная метка в цвете категории.
// Статус на карте не подписывается — он приходит в уведомлениях и карточке обращения.
export function markerSource(
  category: Pick<Category, 'color'>,
  selected = false,
): MarkerSource {
  const size = selected ? 30 : 24
  const halo = selected ? 12.5 : 9.5
  const dot = selected ? 7 : 5.2
  const ring = selected
    ? `<circle cx="15" cy="15" r="12" fill="none" stroke="${category.color}" stroke-width="1.4" opacity="0.9"/>`
    : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 30 30">
    <circle cx="15" cy="15" r="${halo}" fill="${category.color}" fill-opacity="0.16"/>
    ${ring}
    <circle cx="15" cy="15" r="${dot}" fill="${category.color}" stroke="#0b0d10" stroke-width="${selected ? 2.2 : 1.8}"/>
  </svg>`

  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: size,
    height: size,
    anchor: [size / 2, size / 2],
  }
}

// Метка выбранной пользователем точки на карте
export function pointMarkerSource(): MarkerSource {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="30" height="30" viewBox="0 0 30 30">
    <circle cx="15" cy="15" r="10" fill="rgba(229,165,75,0.22)" stroke="#e5a54b" stroke-width="2"/>
    <circle cx="15" cy="15" r="3.5" fill="#e5a54b" stroke="#0f0f11" stroke-width="1.5"/>
  </svg>`
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: 30,
    height: 30,
    anchor: [15, 15],
  }
}
