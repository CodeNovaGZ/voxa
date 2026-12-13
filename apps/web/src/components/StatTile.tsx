import type { ReactNode } from 'react'

interface Props {
  label: string
  value: string
  hint?: ReactNode
  hero?: boolean
}

/** Indicador: etiqueta, valor grande y una nota. `hero` = el número principal del dashboard. */
export function StatTile({ label, value, hint, hero }: Props) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-5 ${hero ? 'sm:col-span-2' : ''}`}>
      <p className="text-sm text-ink-2">{label}</p>
      <p className={`mt-1 font-semibold tracking-tight ${hero ? 'text-5xl' : 'text-2xl'}`}>{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-2">{hint}</p>}
    </div>
  )
}
