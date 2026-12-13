import { Link } from 'react-router'
import { api } from '../lib/api'
import { cop, longDate, monthName } from '../lib/format'
import { useApi, useMonth } from '../lib/hooks'
import { BudgetMeter } from '../components/BudgetMeter'
import { CategoryBars } from '../components/CategoryBars'
import { InsightCard } from '../components/InsightCard'
import { SpendingChart, toCumulative } from '../components/SpendingChart'
import { StatTile } from '../components/StatTile'
import { DataTable, useTableToggle } from '../components/TableToggle'
import { Card, Empty, ErrorBox, Loading, MonthPicker, PageHeader, Refreshing } from '../components/ui'

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export function Dashboard() {
  const [month, setMonth] = useMonth()
  const summary = useApi(() => api.summary(month), [month])
  const insights = useApi(() => api.insights(month), [month])
  const categories = useApi(() => api.categories(), [])
  const evolution = useTableToggle()
  const byCategory = useTableToggle()

  const s = summary.data
  const categoryById = new Map((categories.data?.items ?? []).map((c) => [c.id, c]))

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Tu resumen financiero del mes">
        <MonthPicker month={month} onChange={setMonth} />
      </PageHeader>

      {summary.error && <ErrorBox message={summary.error} onRetry={summary.reload} />}
      {!s && !summary.error && <Loading />}

      {s && (
        <Refreshing loading={summary.loading}>
          {/* Indicadores */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <StatTile
              hero
              label={`Gastado en ${monthName(month)}`}
              value={cop(s.totalSpent)}
              hint={`${s.transactionCount} ${s.transactionCount === 1 ? 'movimiento' : 'movimientos'}`}
            />
            <StatTile
              label="Presupuesto total"
              value={s.totalBudget > 0 ? cop(s.totalBudget) : '—'}
              hint={s.totalBudget > 0 ? 'Suma de tus presupuestos' : <Link className="underline" to="/presupuestos">Crear un presupuesto</Link>}
            />
            <StatTile
              label="Disponible"
              value={s.totalBudget > 0 ? cop(s.budgetRemaining) : '—'}
              hint={
                s.totalBudget === 0
                  ? 'Sin presupuestos'
                  : s.budgetRemaining < 0
                    ? <span className="font-semibold text-critical-text">⛔ Te pasaste del presupuesto</span>
                    : 'En categorías con presupuesto'
              }
            />
            <StatTile label="Promedio diario" value={cop(s.dailyAverage)} hint={`En ${s.daily.length} días del mes`} />
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            {/* Evolución */}
            <Card title="Evolución del gasto" action={evolution.toggle} className="lg:col-span-3">
              {s.transactionCount === 0 ? (
                <Empty>Aún no hay gastos este mes.</Empty>
              ) : evolution.showTable ? (
                <DataTable
                  headers={['Día', 'Gasto del día', 'Acumulado']}
                  rows={toCumulative(s.daily)
                    .filter((d) => d.total > 0)
                    .map((d) => [capitalize(longDate(d.date)), cop(d.total), cop(d.cumulative)])}
                />
              ) : (
                <SpendingChart daily={s.daily} totalBudget={s.totalBudget} />
              )}
            </Card>

            {/* Por categoría */}
            <Card title="Gasto por categoría" action={byCategory.toggle} className="lg:col-span-2">
              {s.byCategory.length === 0 ? (
                <Empty>Sin gastos para mostrar.</Empty>
              ) : byCategory.showTable ? (
                <DataTable
                  headers={['Categoría', 'Gasto', '% del total']}
                  rows={s.byCategory.map((c) => [`${c.icon ?? ''} ${c.name}`, cop(c.total), `${c.percent}%`])}
                />
              ) : (
                <CategoryBars rows={s.byCategory} />
              )}
            </Card>
          </div>

          <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
            {/* Presupuestos cerca del límite */}
            <Card title="Presupuestos que requieren atención" action={<Link to="/presupuestos" className="text-xs text-ink-2 hover:text-ink">Ver todos →</Link>}>
              {s.nearLimit.length === 0 ? (
                <Empty>{s.totalBudget > 0 ? '✅ Todos tus presupuestos están en orden.' : 'Aún no tienes presupuestos.'}</Empty>
              ) : (
                <div className="divide-y divide-line">
                  {s.nearLimit.map((b) => (
                    <BudgetMeter key={b.id} budget={b} category={categoryById.get(b.categoryId)} />
                  ))}
                </div>
              )}
            </Card>

            {/* Insights */}
            <Card title="Insights" action={<Link to="/insights" className="text-xs text-ink-2 hover:text-ink">Ver todos →</Link>}>
              {insights.error ? (
                <ErrorBox message={insights.error} onRetry={insights.reload} />
              ) : !insights.data ? (
                <Loading />
              ) : insights.data.insights.length === 0 ? (
                <Empty>Registra más gastos para ver hallazgos.</Empty>
              ) : (
                <div className="space-y-3">
                  {insights.data.insights.slice(0, 2).map((i) => (
                    <InsightCard key={i.id} insight={i} />
                  ))}
                </div>
              )}
            </Card>
          </div>
        </Refreshing>
      )}
    </>
  )
}
