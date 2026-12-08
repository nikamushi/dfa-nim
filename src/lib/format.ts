const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Asia/Makassar',
})

const DATE_FORMATTER = new Intl.DateTimeFormat('id-ID', {
  dateStyle: 'medium',
  timeZone: 'Asia/Makassar',
})

export const TIME_ZONE_LABEL = 'WITA'

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return '—'
  return `${DATE_TIME_FORMATTER.format(time)} ${TIME_ZONE_LABEL}`
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return '—'
  return DATE_FORMATTER.format(time)
}

const DATE_TIME_SHORT = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Makassar',
})

export function formatDateTimeShort(iso: string | null | undefined): string {
  if (!iso) return '—'
  const time = Date.parse(iso)
  if (!Number.isFinite(time)) return '—'
  return DATE_TIME_SHORT.format(time)
}

export function formatMs(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—'
  return `${value} ms`
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0'
  return new Intl.NumberFormat('id-ID').format(value)
}

const REJECTION_LABELS: Record<string, string> = {
  INSUFFICIENT_LENGTH: 'Digit kurang dari 13',
  NON_DIGIT_CHARACTER: 'Mengandung karakter non-digit',
  EXCESS_LENGTH: 'Melebihi 13 karakter',
}

export function rejectionLabel(reason: string | null | undefined): string {
  if (!reason) return '—'
  return REJECTION_LABELS[reason] ?? reason
}

export function todayInMakassar(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Makassar' }).format(Date.now())
}

export function lastNDates(count: number, endDate: string): string[] {
  const [year, month, day] = endDate.split('-').map(Number)
  if (!year || !month || !day) return []
  const end = Date.UTC(year, month - 1, day)
  const dates: string[] = []
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    dates.push(new Date(end - offset * 86_400_000).toISOString().slice(0, 10))
  }
  return dates
}

export function makassarDayStartIso(date: string): string {
  return `${date}T00:00:00+08:00`
}

export function makassarDayEndIso(date: string): string {
  return `${date}T23:59:59.999+08:00`
}

export function shortId(value: string): string {
  return value.length > 12 ? `${value.slice(0, 8)}…` : value
}

export function characterLabel(character: string): string {
  if (character === '') return '(kosong)'
  if (character === ' ') return '␣'
  if (character === '\t') return '⇥'
  if (character === '\n') return '↵'
  return character
}
