import { useState, type ReactNode } from 'react'
import { Icon } from '../components/Icon'

/** Alterna entre la gráfica y su versión en tabla (accesible y fácil de copiar). */
export function useTableToggle() {
  const [showTable, setShowTable] = useState(false)
  const toggle: ReactNode = (
    <button
      className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm text-ink-2 hover:bg-hover hover:text-ink"
      onClick={() => setShowTable((v) => !v)}
      aria-pressed={showTable}
    >
      <Icon name={showTable ? 'chart' : 'table'} size={16} />
      {showTable ? 'Ver gráfica' : 'Ver tabla'}
    </button>
  )
  return { showTable, toggle }
}
