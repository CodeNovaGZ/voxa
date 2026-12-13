// 68000 -> "$68.000"
export function cop(value: number): string {
  const sign = value < 0 ? '-' : ''
  return sign + '$' + Math.round(Math.abs(value)).toLocaleString('es-CO')
}

// Para ejes: 68000 -> "68 mil", 1500000 -> "1,5 M"
export function copCompact(value: number): string {
  if (Math.abs(value) < 10_000) return cop(value)
  return '$' + new Intl.NumberFormat('es-CO', { notation: 'compact', maximumFractionDigits: 1 }).format(value)
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']

/** Mes actual del navegador en formato YYYY-MM */
export function currentMonth(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function today(): string {
  const d = new Date()
  return `${currentMonth()}-${String(d.getDate()).padStart(2, '0')}`
}

/** "2026-12" -> "diciembre 2026" */
export function monthLabel(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return `${MONTHS[m - 1]} ${y}`
}

/** "2026-12" -> "diciembre" */
export function monthName(month: string): string {
  return MONTHS[Number(month.split('-')[1]) - 1]
}

/** Suma (o resta) meses: shiftMonth("2026-01", -1) -> "2025-12" */
export function shiftMonth(month: string, delta: number): string {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** "2026-12-12" -> "12 dic" */
export function shortDate(date: string): string {
  const [, m, d] = date.split('-').map(Number)
  return `${d} ${MONTHS[m - 1].slice(0, 3)}`
}

/** "2026-12-12" -> "sábado, 12 de diciembre" */
export function longDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
}
