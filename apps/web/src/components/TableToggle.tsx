import { useState, type ReactNode } from 'react'
import { Icon } from './Icon'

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

export function DataTable({ headers, rows }: { headers: string[]; rows: ReactNode[][] }) {
  return (
    <div className="max-h-64 overflow-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-surface text-left text-xs text-ink-2">
          <tr>
            {headers.map((h, i) => (
              <th key={h} className={`border-b border-line py-2 font-medium ${i > 0 ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-line last:border-0">
              {row.map((cell, i) => (
                <td key={i} className={`py-2 ${i > 0 ? 'text-right tabular' : ''}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
