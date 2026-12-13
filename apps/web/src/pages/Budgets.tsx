import { useState } from 'react'
import { api, type BudgetStatus } from '../lib/api'
import { cop, monthName } from '../lib/format'
import { useApi, useMonth } from '../lib/hooks'
import { BudgetMeter } from '../components/BudgetMeter'
import { Button, Card, ConfirmDialog, Empty, ErrorBox, Field, FormActions, FormError, IconButton, inputClass, Loading, Modal, MonthPicker, PageHeader, Refreshing } from '../components/ui'

const parseAmount = (text: string) => Number(text.replace(/\./g, '').replace(',', '.'))

export function Budgets() {
  const [month, setMonth] = useMonth()
  const budgets = useApi(() => api.budgets(month), [month])
  const categories = useApi(() => api.categories(), [])
  const [form, setForm] = useState<BudgetStatus | 'new' | null>(null)
  const [deleting, setDeleting] = useState<BudgetStatus | null>(null)

  const cats = categories.data?.items ?? []
  const catById = new Map(cats.map((c) => [c.id, c]))
  const items = budgets.data?.items ?? []
  const totals = items.reduce((t, b) => ({ limit: t.limit + b.limit, spent: t.spent + b.spent }), { limit: 0, spent: 0 })


  return (
    <>
      <PageHeader title="Presupuestos" subtitle="Límites mensuales por categoría">
        <MonthPicker month={month} onChange={setMonth} />
        <Button icon="plus" onClick={() => setForm('new')}>
          Nuevo presupuesto
        </Button>
      </PageHeader>

      {budgets.error && <ErrorBox message={budgets.error} onRetry={budgets.reload} />}
      {!budgets.data && !budgets.error && <Loading />}

      {budgets.data && (
        <Refreshing loading={budgets.loading}>
          {items.length > 0 && (
            <p className="mb-4 text-ink-2">
              En {monthName(month)} llevas <span className="font-semibold text-ink">{cop(totals.spent)}</span> de{' '}
              <span className="font-semibold text-ink">{cop(totals.limit)}</span> presupuestados.
            </p>
          )}
          <Card>
            {items.length === 0 ? (
              <Empty rufo="completo" action={<Button icon="plus" onClick={() => setForm('new')}>Nuevo presupuesto</Button>}>
                Aún no tienes presupuestos. Crea uno para controlar cuánto gastas en cada categoría, o díselo a Voxa:
                “crea un presupuesto de 200.000 para salud”.
              </Empty>
            ) : (
              <div className="divide-y divide-line">
                {items.map((b) => (
                  <BudgetMeter
                    key={b.id}
                    budget={b}
                    category={catById.get(b.categoryId)}
                    actions={
                      <span className="flex">
                        <IconButton icon="pencil" label={`Editar presupuesto de ${catById.get(b.categoryId)?.name ?? b.categoryId}`} onClick={() => setForm(b)} />
                        <IconButton icon="trash" variant="danger" label={`Eliminar presupuesto de ${catById.get(b.categoryId)?.name ?? b.categoryId}`} onClick={() => setDeleting(b)} />
                      </span>
                    }
                  />
                ))}
              </div>
            )}
          </Card>
          <p className="mt-3 text-xs text-ink-2">
            Los presupuestos se repiten cada mes con el mismo límite. Desde el 80 % se marcan como “cerca del límite”.
          </p>
        </Refreshing>
      )}

      {deleting && (
        <ConfirmDialog
          title="¿Eliminar este presupuesto?"
          message={<>Se borrará el límite mensual de {(catById.get(deleting.categoryId)?.name ?? deleting.categoryId).toLowerCase()} (<span className="tabular font-medium text-ink">{cop(deleting.limit)}</span>). Tus gastos no se borran.</>}
          confirmLabel="Eliminar"
          onConfirm={async () => {
            await api.deleteBudget(deleting.categoryId)
            budgets.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}

      {form && (
        <BudgetForm
          budget={form === 'new' ? null : form}
          options={cats.filter((c) => form !== 'new' || !items.some((b) => b.categoryId === c.id))}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            budgets.reload()
          }}
        />
      )}
    </>
  )
}

function BudgetForm({
  budget,
  options,
  onClose,
  onSaved,
}: {
  budget: BudgetStatus | null
  options: Array<{ id: string; name: string; icon?: string | null }>
  onClose: () => void
  onSaved: () => void
}) {
  const [categoryId, setCategoryId] = useState(budget?.categoryId ?? options[0]?.id ?? '')
  const [limit, setLimit] = useState(budget ? String(budget.limit) : '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const value = parseAmount(limit)
    if (!value || value <= 0) return setError('Escribe un límite mayor a 0')
    setSaving(true)
    setError(null)
    try {
      if (budget) await api.updateBudget(budget.categoryId, value)
      else await api.createBudget({ categoryId, limit: value })
      onSaved()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal title={budget ? 'Editar presupuesto' : 'Nuevo presupuesto'} onClose={onClose}>
      {!budget && options.length === 0 ? (
        <Empty icon="check">Todas las categorías ya tienen presupuesto. Edita uno desde la lista para cambiar su límite.</Empty>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Categoría">
            <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)} disabled={!!budget}>
              {options.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Límite mensual (COP)">
            <input className={inputClass} inputMode="numeric" value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="300.000" autoFocus required />
          </Field>
          {error && <FormError>{error}</FormError>}
          <FormActions saving={saving} onCancel={onClose} />
        </form>
      )}
    </Modal>
  )
}
