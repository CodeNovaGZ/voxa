import { useEffect, useState } from 'react'
import { api, type Category, type Transaction } from '../lib/api'
import { cop, monthName, shortDate, today } from '../lib/format'
import { useApi, useMonth } from '../lib/hooks'
import { Icon } from '../components/Icon'
import {
  Button,
  CategoryLabel,
  ConfirmDialog,
  Empty,
  ErrorBox,
  Field,
  FormActions,
  FormError,
  IconButton,
  inputClass,
  Loading,
  Modal,
  MonthPicker,
  PageHeader,
  Refreshing,
} from '../components/ui'

export function Transactions() {
  const [month, setMonth] = useMonth()
  const [categoryId, setCategoryId] = useState('')
  const [search, setSearch] = useState('')
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Transaction | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Transaction | null>(null)

  // Esperamos 300 ms después de escribir antes de buscar (evita una petición por tecla)
  useEffect(() => {
    const t = setTimeout(() => setQ(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  const list = useApi(() => api.transactions({ month, categoryId: categoryId || undefined, q: q || undefined }), [month, categoryId, q])
  const categories = useApi(() => api.categories(), [])
  const cats = categories.data?.items ?? []
  const catById = new Map(cats.map((c) => [c.id, c]))


  return (
    <>
      <PageHeader title="Movimientos" subtitle="Historial de gastos registrados por voz o desde aquí">
        <MonthPicker month={month} onChange={setMonth} />
        <Button icon="plus" onClick={() => setEditing('new')}>
          Nuevo movimiento
        </Button>
      </PageHeader>

      {/* Filtros */}
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative w-full max-w-xs">
          <Icon name="search" size={16} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-2" />
          <input
            type="search"
            className={`${inputClass} pl-9`}
            placeholder="Buscar por descripción"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Buscar por descripción"
          />
        </div>
        <select
          className={`${inputClass} max-w-52`}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
          aria-label="Filtrar por categoría"
        >
          <option value="">Todas las categorías</option>
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.icon} {c.name}
            </option>
          ))}
        </select>
        {(search || categoryId) && (
          <Button variant="quiet" icon="close" onClick={() => { setSearch(''); setCategoryId('') }}>
            Limpiar filtros
          </Button>
        )}
      </div>

      {list.error && <ErrorBox message={list.error} onRetry={list.reload} />}
      {!list.data && !list.error && <Loading rows={6} />}

      {list.data && (
        <Refreshing loading={list.loading}>
          <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
            {list.data.items.length === 0 ? (
              search || categoryId ? (
                <Empty icon="search" action={<Button variant="ghost" onClick={() => { setSearch(''); setCategoryId('') }}>Limpiar filtros</Button>}>
                  No hay movimientos con estos filtros.
                </Empty>
              ) : (
                <Empty rufo="escuchando" action={<Button icon="plus" onClick={() => setEditing('new')}>Nuevo movimiento</Button>}>
                  Aún no hay gastos en {monthName(month)}. Díselos a Voxa desde el celular o agrégalos aquí.
                </Empty>
              )
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-surface-2/50 text-left text-xs text-ink-2">
                  <tr className="border-b border-line">
                    <th className="px-4 py-3 font-medium">Fecha</th>
                    <th className="px-4 py-3 font-medium">Descripción</th>
                    <th className="px-4 py-3 font-medium">Categoría</th>
                    <th className="px-4 py-3 text-right font-medium">Monto</th>
                    <th className="px-4 py-3"><span className="sr-only">Acciones</span></th>
                  </tr>
                </thead>
                <tbody>
                  {list.data.items.map((t) => {
                    const c = catById.get(t.categoryId)
                    return (
                      <tr key={t.id} className="border-b border-line last:border-0 hover:bg-hover">
                        <td className="px-4 py-3 whitespace-nowrap text-ink-2 tabular">{shortDate(t.date)}</td>
                        <td className="px-4 py-3">{t.description || <span className="text-ink-2">Sin descripción</span>}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <CategoryLabel name={c?.name ?? t.categoryId} color={c?.color} icon={c?.icon} />
                        </td>
                        <td className="px-4 py-3 text-right font-medium whitespace-nowrap tabular">{cop(t.amount)}</td>
                        <td className="px-2 py-1.5 text-right whitespace-nowrap">
                          <IconButton icon="pencil" label={`Editar ${t.description || 'movimiento'}`} onClick={() => setEditing(t)} />
                          <IconButton icon="trash" variant="danger" label={`Eliminar ${t.description || 'movimiento'}`} onClick={() => setDeleting(t)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-line">
                    <td colSpan={3} className="px-4 py-3 text-xs text-ink-2">
                      {list.data.count} {list.data.count === 1 ? 'movimiento' : 'movimientos'}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular">{cop(list.data.total)}</td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            )}
          </div>
        </Refreshing>
      )}

      {deleting && (
        <ConfirmDialog
          title="¿Eliminar este movimiento?"
          message={<>Se borrará «{deleting.description || 'Movimiento'}» por <span className="tabular font-medium text-ink">{cop(deleting.amount)}</span>. No se puede deshacer.</>}
          confirmLabel="Eliminar"
          onConfirm={async () => {
            await api.deleteTransaction(deleting.id)
            list.reload()
          }}
          onClose={() => setDeleting(null)}
        />
      )}

      {editing && (
        <TransactionForm
          transaction={editing === 'new' ? null : editing}
          categories={cats}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null)
            list.reload()
          }}
        />
      )}
    </>
  )
}

function TransactionForm({
  transaction,
  categories,
  onClose,
  onSaved,
}: {
  transaction: Transaction | null
  categories: Category[]
  onClose: () => void
  onSaved: () => void
}) {
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '')
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? 'FOOD')
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [date, setDate] = useState(transaction?.date ?? today())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    // Acepta "32.000" o "32000"
    const value = Number(amount.replace(/\./g, '').replace(',', '.'))
    if (!value || value <= 0) return setError('Escribe un monto mayor a 0')

    setSaving(true)
    setError(null)
    try {
      const body = { amount: value, categoryId, description: description.trim() || null, date }
      if (transaction) await api.updateTransaction(transaction.id, body)
      else await api.createTransaction(body)
      onSaved()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal title={transaction ? 'Editar movimiento' : 'Nuevo movimiento'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Monto (COP)" hint="Puedes escribir 32.000 o 32000">
          <input className={inputClass} inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="32.000" autoFocus required />
        </Field>
        <Field label="Categoría">
          <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Descripción (opcional)">
          <input className={inputClass} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Gasolina" />
        </Field>
        <Field label="Fecha">
          <input className={inputClass} type="date" value={date} max={today()} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        {error && <FormError>{error}</FormError>}
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  )
}
