import type { Insight } from '../lib/api'

// Severidad: color de estado + ícono + texto
const SEVERITY = {
  ALERT: { label: 'Alerta', icon: '⛔', color: 'var(--critical)' },
  WARNING: { label: 'Atención', icon: '⚠️', color: 'var(--warning)' },
  INFO: { label: 'Dato', icon: '💡', color: 'var(--series-1)' },
} as const

export function InsightCard({ insight }: { insight: Insight }) {
  const s = SEVERITY[insight.severity]
  return (
    <article className="rounded-xl border border-line bg-surface p-4" style={{ borderLeft: `4px solid ${s.color}` }}>
      <p className="mb-1 text-xs font-medium text-ink-2">
        <span aria-hidden>{s.icon}</span> {s.label}
      </p>
      <h3 className="font-semibold">{insight.title}</h3>
      <p className="mt-1 text-sm text-ink-2">{insight.explanation}</p>
    </article>
  )
}
