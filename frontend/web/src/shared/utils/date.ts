export const MONTHS_ES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
]

export const WEEKDAYS_ES = ['Lu', 'Ma', 'Mi', 'Ju', 'Vi', 'Sá', 'Do']

type DateParts = { year: number; month: number; day: number }

export function parseDateParts(value: string | null | undefined): DateParts | null {
  if (!value) return null
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (!year || month < 1 || month > 12 || day < 1 || day > 31) return null
  return { year, month, day }
}

function isDateOnly(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value)
}

function formatDateParts(day: number, monthIndex: number, year: number) {
  return `${day} de ${MONTHS_ES[monthIndex]} del ${year}`
}

export function formatLongDate(value: string | null | undefined) {
  if (!value) return '--'
  if (isDateOnly(value)) {
    const parts = parseDateParts(value)
    if (!parts) return '--'
    return formatDateParts(parts.day, parts.month - 1, parts.year)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  return formatDateParts(date.getDate(), date.getMonth(), date.getFullYear())
}

export function formatLongDateTime(value: string | null | undefined) {
  if (!value) return '--'
  if (isDateOnly(value)) {
    const parts = parseDateParts(value)
    if (!parts) return '--'
    return formatDateParts(parts.day, parts.month - 1, parts.year)
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '--'
  const formatted = formatDateParts(date.getDate(), date.getMonth(), date.getFullYear())
  const hours = date.getHours()
  const minutes = date.getMinutes()
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hours12 = hours % 12 === 0 ? 12 : hours % 12
  return `${formatted} ${hours12}:${String(minutes).padStart(2, '0')} ${suffix}`
}

export function toIsoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function todayIso() {
  return toIsoDate(new Date())
}

export function validateDateRange(from: string, to: string): string | null {
  const today = todayIso()
  if (from && from > today) return 'La fecha desde no puede ser posterior a la fecha actual.'
  if (to && to > today) return 'La fecha hasta no puede ser posterior a la fecha actual.'
  if (from && to && from >= to)
    return 'La fecha desde debe ser anterior a la fecha hasta (mínimo un día de diferencia).'
  return null
}
