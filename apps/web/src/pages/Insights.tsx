import { api } from '../lib/api'
import { monthName } from '../lib/format'
import { useApi, useMonth } from '../lib/hooks'
import { InsightCard } from '../components/InsightCard'
import { Button, Empty, ErrorBox, Loading, MonthPicker, PageHeader, Refreshing } from '../components/ui'

export function Insights() {
  const [month, setMonth] = useMonth()
  const insights = useApi(() => api.insights(month), [month])
  const data = insights.data

  return (
    <>
      <PageHeader title="Insights" subtitle="Hallazgos sobre tus gastos, explicados con IA">
        <MonthPicker month={month} onChange={setMonth} />
        <Button variant="ghost" icon="refresh" onClick={insights.reload} disabled={insights.loading}>
          Actualizar
        </Button>
      </PageHeader>

      {insights.error && <ErrorBox message={insights.error} onRetry={insights.reload} />}
      {!data && !insights.error && <Loading rows={4} />}

      {data && (
        <Refreshing loading={insights.loading}>
          {data.insights.length === 0 ? (
            <Empty rufo="analizando">En {monthName(month)} todavía no hay suficientes datos para encontrar patrones. Registra algunos gastos más.</Empty>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.insights.map((i) => (
                <InsightCard key={i.id} insight={i} level="h2" />
              ))}
            </div>
          )}
          <p className="mt-6 max-w-prose text-xs text-ink-2">
            {data.generatedBy === 'bedrock'
              ? 'Los cálculos se hacen con tus datos reales; Amazon Bedrock solo redacta la explicación.'
              : 'Explicaciones generadas a partir de los cálculos (la IA no estuvo disponible).'}
          </p>
        </Refreshing>
      )}
    </>
  )
}
