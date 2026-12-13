import type { Insight } from '../lib/api'
import { Icon, type IconName } from './Icon'

// Severidad: ícono + texto + color (nunca solo color)
const SEVERITY: Record<Insight['severity'], { label: string; icon: IconName; tone: string }> = {
  ALERT: { label: 'Alerta', icon: 'alert', tone: 'text-critical-text bg-critical/12' },
  WARNING: { label: 'Atención', icon: 'warning', tone: 'text-warning-text bg-warning/15' },
  INFO: { label: 'Dato', icon: 'bulb', tone: 'text-brand bg-brand-soft' },
}

/** `level`: h2 si va directo bajo el título de la página, h3 si va dentro de una tarjeta con título. */
export function InsightCard({ insight, level = 'h3' }: { insight: Insight; level?: 'h2' | 'h3' }) {
  const s = SEVERITY[insight.severity]
  const Heading = level
  return (
    <article className="flex gap-4 rounded-2xl border border-line bg-surface p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${s.tone}`} aria-hidden>
        <Icon name={s.icon} />
      </span>
      <div className="min-w-0">
        <p className={`text-xs font-semibold ${s.tone.split(' ')[0]}`}>{s.label}</p>
        <Heading className="mt-0.5 font-semibold text-pretty">{insight.title}</Heading>
        <p className="mt-1.5 max-w-prose text-sm leading-relaxed text-ink-2">{insight.explanation}</p>
      </div>
    </article>
  )
}
