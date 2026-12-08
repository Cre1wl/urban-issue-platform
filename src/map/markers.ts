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

// Метка объявления: крупный ромб в цвете категории, чтобы отличать его от обращений
export function announcementMarkerSource(
  category: Pick<Category, 'color'>,
  selected = false,
): MarkerSource {
  const size = selected ? 40 : 34
  const half = selected ? 7.2 : 6.2
  const ring = selected
    ? `<circle cx="15" cy="15" r="13" fill="none" stroke="${category.color}" stroke-width="1.8"/>`
    : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 30 30">
    <circle cx="15" cy="15" r="13.5" fill="${category.color}" fill-opacity="${selected ? 0.26 : 0.18}"/>
    ${ring}
    <rect x="${15 - half}" y="${15 - half}" width="${half * 2}" height="${half * 2}" rx="2.2"
      transform="rotate(45 15 15)" fill="${category.color}" stroke="#0b0d10" stroke-width="2.2"/>
    <circle cx="15" cy="15" r="2.4" fill="#0b0d10" fill-opacity="0.5"/>
  </svg>`

  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: size,
    height: size,
    anchor: [size / 2, size / 2],
  }
}

// Точка, к которой пользователь перешёл из карточки объявления:
// крупный нумерованный маркер с пунктирным кольцом, чтобы не терялся среди соседних
export function focusedLocationMarkerSource(
  category: Pick<Category, 'color'>,
  index: number,
): MarkerSource {
  const size = 48
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">
    <circle cx="16" cy="16" r="15" fill="${category.color}" fill-opacity="0.18"/>
    <circle cx="16" cy="16" r="12.6" fill="none" stroke="${category.color}" stroke-width="1.6" stroke-dasharray="3 3"/>
    <circle cx="16" cy="16" r="9.4" fill="${category.color}" stroke="#0b0d10" stroke-width="2.4"/>
    <text x="16" y="20" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Arial, sans-serif"
      font-size="11" font-weight="700" fill="#fff" stroke="#0b0d10" stroke-width="0.7" paint-order="stroke">${index + 1}</text>
  </svg>`
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: size,
    height: size,
    anchor: [size / 2, size / 2],
  }
}

// Нумерованная точка для редактора мест объявления
export function locationMarkerSource(index: number): MarkerSource {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 28 28">
    <circle cx="14" cy="14" r="12.5" fill="#e5a54b" fill-opacity="0.22"/>
    <circle cx="14" cy="14" r="9.5" fill="#e5a54b" stroke="#0b0d10" stroke-width="2.2"/>
    <text x="14" y="18" text-anchor="middle" font-family="-apple-system, Segoe UI, Roboto, Arial, sans-serif"
      font-size="11" font-weight="700" fill="#1a1408">${index + 1}</text>
  </svg>`
  return {
    src: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
    width: 32,
    height: 32,
    anchor: [16, 16],
  }
}
