import type { Summary } from './api'

/** Un día de la gráfica de evolución del gasto. */
export interface Point {
  date: string
  day: number
  total: number // gasto de ese día
  cumulative: number // acumulado del mes hasta ese día
}

/** Gasto diario → acumulado del mes día a día (para la curva de evolución). */
export function toCumulative(daily: Summary['daily']): Point[] {
  let running = 0
  return daily.map((d) => {
    running += d.total
    return { date: d.date, day: Number(d.date.slice(8, 10)), total: d.total, cumulative: running }
  })
}
