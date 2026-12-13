import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Summary } from '../lib/api'
import { cop, copCompact, longDate } from '../lib/format'

interface Point {
  date: string
  day: number
  total: number // gasto de ese día
  cumulative: number // acumulado del mes hasta ese día
}

/** Eje Y con números redondos: 0, 50 mil, 100 mil, 150 mil… (pasos de 1, 2 o 5 × 10ⁿ) */
function niceTicks(max: number, count = 4): number[] {
  if (max <= 0) return [0, 1]
  const rough = max / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = ([1, 2, 5, 10].find((m) => m * power >= rough) ?? 10) * power
  const top = Math.ceil(max / step) * step
  return Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step)
}

export function toCumulative(daily: Summary['daily']): Point[] {
  let running = 0
  return daily.map((d) => {
    running += d.total
    return { date: d.date, day: Number(d.date.slice(8, 10)), total: d.total, cumulative: running }
  })
}

function ChartTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: Point }> }) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
      <p className="mb-1 text-ink-2 first-letter:uppercase">{longDate(p.date)}</p>
      <p className="flex items-center gap-2">
        <span className="inline-block h-0.5 w-3" style={{ backgroundColor: 'var(--series-1)' }} aria-hidden />
        <span className="font-semibold text-ink tabular">{cop(p.cumulative)}</span>
        <span className="text-ink-2">acumulado</span>
      </p>
      <p className="mt-0.5 pl-5 text-ink-2">
        <span className="font-medium text-ink tabular">{cop(p.total)}</span> ese día
      </p>
    </div>
  )
}

/**
 * Evolución del gasto: línea del acumulado del mes. Si hay presupuestos,
 * una línea punteada marca el presupuesto total como referencia.
 */
export function SpendingChart({ daily, totalBudget }: { daily: Summary['daily']; totalBudget: number }) {
  const data = toCumulative(daily)
  const ticks = niceTicks(Math.max(data.at(-1)?.cumulative ?? 0, totalBudget))

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 16, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--grid)" strokeWidth={1} />
          <XAxis
            dataKey="day"
            tickLine={false}
            axisLine={{ stroke: 'var(--axis)' }}
            tick={{ fill: 'var(--ink-2)', fontSize: 12 }}
            interval="preserveStartEnd"
            minTickGap={16}
          />
          <YAxis
            tickFormatter={copCompact}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--ink-2)', fontSize: 12 }}
            width={72}
            domain={[0, ticks.at(-1)!]}
            ticks={ticks}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: 'var(--axis)', strokeWidth: 1 }} />
          {totalBudget > 0 && (
            <ReferenceLine
              y={totalBudget}
              stroke="var(--ink-2)"
              strokeWidth={1.5}
              strokeDasharray="6 4"
              label={{
                value: `Presupuesto ${cop(totalBudget)}`,
                position: 'insideTopRight',
                fill: 'var(--ink-2)',
                fontSize: 12,
              }}
            />
          )}
          <Area
            type="linear"
            dataKey="cumulative"
            stroke="var(--series-1)"
            strokeWidth={2}
            fill="var(--series-1-wash)"
            fillOpacity={1}
            dot={false}
            activeDot={{ r: 5, fill: 'var(--series-1)', stroke: 'var(--surface)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
