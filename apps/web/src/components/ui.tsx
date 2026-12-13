import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { currentMonth, monthLabel, shiftMonth } from '../lib/format'
import { Icon, type IconName } from './Icon'
import { Rufo, type RufoMood } from './Rufo'

// ─── Encabezado de página con la fila de filtros ──────────────────────────────

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-[1.75rem] leading-tight font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink-2">{subtitle}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  )
}

// ─── Selector de mes (filtro principal) ───────────────────────────────────────

export function MonthPicker({ month, onChange }: { month: string; onChange: (m: string) => void }) {
  const isCurrent = month >= currentMonth()
  const btn =
    'flex h-9 w-9 items-center justify-center rounded-full text-ink-2 hover:bg-hover hover:text-ink disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <div className="flex items-center rounded-full border border-line bg-surface p-0.5">
      <button className={btn} onClick={() => onChange(shiftMonth(month, -1))} aria-label="Mes anterior">
        <Icon name="chevronLeft" />
      </button>
      <span className="min-w-36 text-center text-sm font-medium capitalize" aria-live="polite">
        {monthLabel(month)}
      </span>
      <button className={btn} onClick={() => onChange(shiftMonth(month, 1))} disabled={isCurrent} aria-label="Mes siguiente">
        <Icon name="chevronRight" />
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
    <section className={`rounded-2xl border border-line bg-surface p-5 ${className}`}>
      {(title || action) && (
        <div className="mb-4 flex min-h-8 items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  )
}

// ─── Botones ──────────────────────────────────────────────────────────────────

const BUTTON = {
  primary: 'bg-brand text-brand-ink hover:brightness-110',
  ghost: 'border border-line bg-surface text-ink hover:bg-hover',
  danger: 'text-critical-text hover:bg-hover',
  destructive: 'bg-critical text-page hover:brightness-110',
  quiet: 'text-ink-2 hover:bg-hover hover:text-ink',
}

export function Button({
  variant = 'primary',
  icon,
  className = '',
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof BUTTON; icon?: IconName }) {
  return (
    <button
      className={`inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-medium transition-[filter,background-color] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${BUTTON[variant]} ${className}`}
      {...props}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  )
}

/** Botón solo con ícono (acciones de fila). `label` es lo que lee el lector de pantalla. */
export function IconButton({
  icon,
  label,
  variant = 'quiet',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string; variant?: 'quiet' | 'danger' }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-full ${BUTTON[variant]}`}
      {...props}
    >
      <Icon name={icon} size={16} />
    </button>
  )
}

/** Enlace pequeño en el encabezado de una tarjeta ("Ver todos"). */
export const cardLinkClass = 'shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm text-ink-2 hover:bg-hover hover:text-ink'

export const inputClass =
  'w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-2 focus:border-brand focus:outline-none focus-visible:outline-none focus:ring-3 focus:ring-brand/20'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-ink-2">{hint}</span>}
    </label>
  )
}

/** Error de un formulario: qué falló y cómo arreglarlo. */
export function FormError({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-2 text-sm text-critical-text" role="alert">
      <Icon name="alert" size={16} className="mt-0.5" />
      {children}
    </p>
  )
}

// ─── Estados: error, vacío, cargando ──────────────────────────────────────────

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4" role="alert">
      <p className="flex items-center gap-3 text-sm">
        <Rufo mood="alerta" size={44} />
        <span>
          <span className="block font-semibold">No se pudieron cargar los datos</span>
          <span className="text-ink-2">{message}. Revisa tu conexión e inténtalo de nuevo.</span>
        </span>
      </p>
      {onRetry && (
        <Button variant="ghost" icon="refresh" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  )
}

/**
 * Estado vacío: dice qué falta y, si se puede, ofrece la acción para llenarlo.
 * `rufo` muestra a la mascota con ese ánimo; `icon`, un ícono pequeño (para casos más neutros).
 */
export function Empty({ children, action, icon, rufo }: { children: ReactNode; action?: ReactNode; icon?: IconName; rufo?: RufoMood }) {
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
      {rufo && <Rufo mood={rufo} size={rufo === 'completo' ? 64 : 72} />}
      {!rufo && icon && (
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-soft text-brand">
          <Icon name={icon} size={20} />
        </span>
      )}
      <p className="max-w-sm text-sm text-ink-2">{children}</p>
      {action}
    </div>
  )
}

/** Mientras llega la primera respuesta: bloques grises con la forma del contenido. */
export function Loading({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3 py-2" role="status" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-2" style={{ animationDelay: `${i * 120}ms` }} />
      ))}
    </div>
  )
}

/** Mientras se recargan los datos, lo anterior queda visible y atenuado (sin saltos). */
export function Refreshing({ loading, children }: { loading: boolean; children: ReactNode }) {
  return (
    <div className={`transition-opacity ${loading ? 'opacity-50' : ''}`} aria-busy={loading}>
      {children}
    </div>
  )
}

// ─── Ventana modal (<dialog> nativo) ──────────────────────────────────────────

/**
 * Se abre al montarse. Se cierra con Esc, con clic fuera (closedby="any"), o con el botón ✕;
 * en todos los casos avisa con onClose. El navegador atrapa el foco dentro mientras está abierta.
 */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    dialog.showModal()
    // showModal enfoca el primer botón (el ✕); preferimos el elemento marcado o el primer campo
    dialog.querySelector<HTMLElement>('[data-autofocus], input, select, textarea')?.focus()

    // Safari aún no soporta closedby: cerramos a mano si el clic cae fuera del cuadro
    const onClick = (event: MouseEvent) => {
      if ('closedBy' in HTMLDialogElement.prototype || event.target !== dialog) return
      const r = dialog.getBoundingClientRect()
      const inside = r.top <= event.clientY && event.clientY <= r.bottom && r.left <= event.clientX && event.clientX <= r.right
      if (!inside) dialog.close()
    }
    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [])

  return (
    <dialog
      ref={ref}
      {...({ closedby: 'any' } as object)}
      aria-labelledby={titleId}
      onClose={onClose}
      className="voxa-dialog m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-6 text-ink shadow-2xl"
    >
      <div className="mb-5 flex items-center justify-between gap-2">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        <IconButton icon="close" label="Cerrar" onClick={() => ref.current?.close()} />
      </div>
      {children}
    </dialog>
  )
}

/**
 * Confirmación de una acción que no se puede deshacer (reemplaza a confirm()/alert() del navegador).
 * El foco empieza en "Cancelar"; si la acción falla, el error se muestra aquí mismo.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: {
  title: string
  message: ReactNode
  confirmLabel: string
  onConfirm: () => Promise<void>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setBusy(true)
    setError(null)
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-ink-2">{message}</p>
      {error && <div className="mt-4"><FormError>{error}</FormError></div>}
      <div className="flex justify-end gap-2 pt-6">
        <Button type="button" variant="ghost" onClick={onClose} data-autofocus>
          Cancelar
        </Button>
        <Button type="button" variant="destructive" icon="trash" onClick={confirm} disabled={busy}>
          {busy ? 'Eliminando…' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}

/** Pie de un formulario dentro del modal: Cancelar + acción principal. */
export function FormActions({ saving, onCancel, submitLabel = 'Guardar' }: { saving: boolean; onCancel: () => void; submitLabel?: string }) {
  return (
    <div className="flex justify-end gap-2 pt-3">
      <Button type="button" variant="ghost" onClick={onCancel}>
        Cancelar
      </Button>
      <Button type="submit" disabled={saving}>
        {saving ? 'Guardando…' : submitLabel}
      </Button>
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
