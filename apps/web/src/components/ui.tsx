import type { ReactNode } from 'react'
import { currentMonth, monthLabel, shiftMonth } from '../lib/format'

// ─── Encabezado de página con la fila de filtros ──────────────────────────────

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold">{title}</h1>
        {subtitle && <p className="text-sm text-ink-2">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

// ─── Selector de mes (filtro principal) ───────────────────────────────────────

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const isCurrent = month >= currentMonth()
  const btn = 'rounded-md px-2.5 py-1.5 text-ink-2 hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <div className="flex items-center rounded-lg border border-line bg-surface">
      <button className={btn} onClick={() => onChange(shiftMonth(month, -1))} aria-label="Mes anterior">
        ‹
      </button>
      <span className="min-w-36 text-center text-sm font-medium capitalize">{monthLabel(month)}</span>
      <button className={btn} onClick={() => onChange(shiftMonth(month, 1))} disabled={isCurrent} aria-label="Mes siguiente">
        ›
      </button>
    </div>
  )
}

// ─── Tarjeta ──────────────────────────────────────────────────────────────────

export function Card({
  title,
  action,
  children,
  className = '',
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`rounded-xl border border-line bg-surface p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-2">
          {title && <h2 className="text-sm font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

// ─── Botones ──────────────────────────────────────────────────────────────────

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' | 'danger' }) {
  const styles = {
    primary: 'bg-brand text-brand-ink hover:opacity-90',
    ghost: 'border border-line bg-surface text-ink hover:bg-hover',
    danger: 'text-critical-text hover:bg-hover',
  }[variant]
  return (
    <button
      className={`rounded-lg px-3 py-1.5 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
      {...props}
    />
  )
}

export const inputClass =
  'w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-2 focus:border-brand focus:outline-none'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-ink-2">{label}</span>
      {children}
    </label>
  )
}

// ─── Estados: error, vacío, cargando ──────────────────────────────────────────

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-4 text-sm" role="alert">
      <span>
        <span aria-hidden>⛔ </span>
        <span className="font-semibold">Error:</span> {message}
      </span>
      {onRetry && (
        <Button variant="ghost" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="py-6 text-center text-sm text-ink-2">{children}</p>
}

export function Loading() {
  return <p className="py-10 text-center text-sm text-ink-2">Cargando…</p>
}

/** Mientras se recargan los datos, lo anterior queda visible y atenuado (sin saltos). */
export function Refreshing({ loading, children }: { loading: boolean; children: ReactNode }) {
  return <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`}>{children}</div>
}

// ─── Ventana modal ────────────────────────────────────────────────────────────

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
    >
      <div
        className="w-full max-w-md rounded-xl border border-line bg-surface p-5 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="rounded-md px-2 text-ink-2 hover:bg-hover" aria-label="Cerrar">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

// ─── Categoría con su color e ícono ───────────────────────────────────────────

export function CategoryLabel({ name, color, icon }: { name: string; color?: string; icon?: string | null }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color ?? 'var(--axis)' }} aria-hidden />
      {icon && <span aria-hidden>{icon}</span>}
      <span>{name}</span>
    </span>
  )
}
