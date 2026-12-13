import { useState } from 'react'
import { api, type Category } from '../lib/api'
import { useApi } from '../lib/hooks'
import { Button, Empty, ErrorBox, Field, FormActions, FormError, IconButton, inputClass, Loading, Modal, PageHeader, Refreshing } from '../components/ui'
import { Icon } from '../components/Icon'

export function Categories() {
  const categories = useApi(() => api.categories(), [])
  const [form, setForm] = useState<Category | 'new' | null>(null)
  const items = categories.data?.items ?? []

  return (
    <>
      <PageHeader title="Categorías" subtitle="Las predeterminadas son las que Voxa reconoce cuando hablas">
        <Button icon="plus" onClick={() => setForm('new')}>
          Nueva categoría
        </Button>
      </PageHeader>

      {categories.error && <ErrorBox message={categories.error} onRetry={categories.reload} />}
      {!categories.data && !categories.error && <Loading rows={4} />}

      {categories.data && (
        <Refreshing loading={categories.loading}>
          {items.length === 0 ? (
            <Empty icon="tag" action={<Button icon="plus" onClick={() => setForm('new')}>Nueva categoría</Button>}>No hay categorías.</Empty>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((c) => (
                <li key={c.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4">
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl"
                    style={{ backgroundColor: `${c.color}24`, color: c.color }}
                    aria-hidden
                  >
                    {c.icon || <Icon name="tag" />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{c.name}</span>
                    <span className="text-xs text-ink-2">{c.isDefault ? 'Predeterminada' : 'Personalizada'}</span>
                  </span>
                  <IconButton icon="pencil" label={`Editar ${c.name}`} onClick={() => setForm(c)} />
                </li>
              ))}
            </ul>
          )}
        </Refreshing>
      )}

      {form && (
        <CategoryForm
          category={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null)
            categories.reload()
          }}
        />
      )}
    </>
  )
}

function CategoryForm({ category, onClose, onSaved }: { category: Category | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(category?.name ?? '')
  const [icon, setIcon] = useState(category?.icon ?? '')
  const [color, setColor] = useState(category?.color ?? '#2340C8')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return setError('Escribe un nombre')
    setSaving(true)
    setError(null)
    try {
      const body = { name: name.trim(), color, icon: icon.trim() || null }
      if (category) await api.updateCategory(category.id, body)
      else await api.createCategory(body)
      onSaved()
    } catch (err) {
      setError((err as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal title={category ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Nombre">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Mascotas" autoFocus required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Emoji (opcional)">
            <input className={inputClass} value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="🐶" maxLength={4} />
          </Field>
          <Field label="Color">
            <input className={`${inputClass} h-[38px] p-1`} type="color" value={color} onChange={(e) => setColor(e.target.value)} />
          </Field>
        </div>
        {!category && (
          <p className="text-xs text-ink-2">
            Por ahora, al hablar con Voxa los gastos se clasifican en las 8 categorías predeterminadas. Las nuevas se usan desde este panel.
          </p>
        )}
        {error && <FormError>{error}</FormError>}
        <FormActions saving={saving} onCancel={onClose} />
      </form>
    </Modal>
  )
}
