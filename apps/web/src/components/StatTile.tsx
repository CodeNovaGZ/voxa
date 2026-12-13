import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string
  hint?: ReactNode
}

/** Indicador secundario: etiqueta, valor y una nota. Va dentro de <StatStrip>. */
export function StatTile({ label, value, hint }: Props) {
  return (
    <div className="px-5 py-4">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
      {hint && <dd className="mt-0.5 text-xs text-ink-2">{hint}</dd>}
    </div>
  )
}

/** Fila de indicadores en una sola superficie, separados por líneas (no una tarjeta por número). */
export function StatStrip({ children }: { children: ReactNode }) {
  return (
    <dl className="grid divide-y divide-line rounded-2xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
      {children}
    </dl>
  )
}
