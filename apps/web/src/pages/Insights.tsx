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
        <Button variant="ghost" onClick={insights.reload} disabled={insights.loading}>
          ↻ Actualizar
        </Button>
      </PageHeader>

      {insights.error && <ErrorBox message={insights.error} onRetry={insights.reload} />}
      {!data && !insights.error && <Loading />}

      {data && (
        <Refreshing loading={insights.loading}>
          {data.insights.length === 0 ? (
            <Empty>En {monthName(month)} todavía no hay suficientes datos para encontrar patrones.</Empty>
          ) : (
            <div className="grid gap-3 md:grid-cols-2">
              {data.insights.map((i) => (
                <InsightCard key={i.id} insight={i} />
              ))}
            </div>
          )}
          <p className="mt-4 text-xs text-ink-2">
            {data.generatedBy === 'bedrock'
              ? '🤖 Los cálculos los hace el backend con tus datos reales; Amazon Bedrock solo redacta la explicación.'
              : '📐 Explicaciones generadas a partir de los cálculos (la IA no estuvo disponible).'}
          </p>
        </Refreshing>
      )}
    </>
  )
}
