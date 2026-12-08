// Форматирование дат и чисел в интерфейсе
export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  return new Date(value).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  return new Date(value).toLocaleString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return ''
  return new Date(value).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })
}

// Значение для input[type=datetime-local] без сдвига часового пояса
export function formatDateTimeLocal(value: string | Date | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`
}

// Период действия объявления: один день показывается компактно
export function formatPeriod(start: string | null | undefined, end: string | null | undefined): string {
  if (!start) return ''
  const from = new Date(start)
  if (Number.isNaN(from.getTime())) return ''

  if (!end) return `с ${formatDateTime(start)}`
  const to = new Date(end)
  if (Number.isNaN(to.getTime())) return `с ${formatDateTime(start)}`

  const sameDay =
    from.getFullYear() === to.getFullYear() &&
    from.getMonth() === to.getMonth() &&
    from.getDate() === to.getDate()

  if (sameDay) return `${formatDate(start)}, ${formatTime(start)}–${formatTime(end)}`
  return `${formatDate(start)}, ${formatTime(start)} — ${formatDate(end)}, ${formatTime(end)}`
}

// Короткая относительная дата для ленты уведомлений
export function formatRelative(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  const diff = Date.now() - date.getTime()
  if (Number.isNaN(diff)) return ''

  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return 'только что'
  if (minutes < 60) return `${minutes} мин назад`

  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ч назад`

  const days = Math.floor(hours / 24)
  if (days === 1) return 'вчера'
  if (days < 7) return `${days} дн назад`

  return formatDate(value)
}

export function plural(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return one
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return few
  return many
}

export function formatHours(hours: number | null): string {
  if (hours === null) return '—'
  if (hours < 24) return `${hours} ч`
  return `${Math.round(hours / 24)} дн`
}

export function resolveLabel(hours: number | null): string {
  if (!hours) return ''
  return hours < 24 ? `${hours} ч` : `${Math.round(hours / 24)} дн`
}
