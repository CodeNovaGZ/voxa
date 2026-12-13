import type { BudgetStatus, Category } from '../lib/api'
import { cop } from '../lib/format'
import { Icon } from './Icon'
import { CategoryLabel } from './ui'

// Estado del presupuesto: color + ícono + texto (nunca solo color)
const BUDGET_STATUS = {
  OK: { label: 'En orden', icon: 'check', text: 'text-ink-2', fill: 'var(--series-1)' },
  WARNING: { label: 'Cerca del límite', icon: 'warning', text: 'text-warning-text', fill: 'var(--warning)' },
  EXCEEDED: { label: 'Superado', icon: 'alert', text: 'text-critical-text', fill: 'var(--critical)' },
} as const

interface Props {
  budget: BudgetStatus
  category?: Category
  actions?: React.ReactNode
}

/** Barra de progreso de un presupuesto: nombre, barra y cifras. */
export function BudgetMeter({ budget, category, actions }: Props) {
  const status = BUDGET_STATUS[budget.status]
  const width = Math.min(budget.percentUsed, 100)

  return (
    <div className="py-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <span className="font-medium">
          <CategoryLabel name={category?.name ?? budget.categoryId} color={category?.color} icon={category?.icon} />
        </span>
        <span className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1 text-xs font-medium ${status.text}`}>
            <Icon name={status.icon} size={14} /> {status.label}
          </span>
          {actions}
        </span>
      </div>

      <div
        className="h-2.5 overflow-hidden rounded-full"
        style={{ backgroundColor: 'var(--series-1-track)' }}
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(budget.percentUsed)}
        aria-label={`${category?.name ?? budget.categoryId}: ${budget.percentUsed}% usado`}
      >
        <div className="h-full rounded-full" style={{ width: `${width}%`, backgroundColor: status.fill }} />
      </div>

      <div className="mt-1.5 flex justify-between text-xs text-ink-2 tabular">
        <span>
          <span className="font-semibold text-ink">{cop(budget.spent)}</span> de {cop(budget.limit)} ·{' '}
          {budget.percentUsed}%
        </span>
        <span className={budget.remaining < 0 ? 'font-semibold text-critical-text' : ''}>
          {budget.remaining < 0 ? `Excedido por ${cop(-budget.remaining)}` : `Quedan ${cop(budget.remaining)}`}
        </span>
      </div>
    </div>
  )
}
