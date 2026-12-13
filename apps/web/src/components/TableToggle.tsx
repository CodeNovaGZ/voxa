import { useState, type ReactNode } from 'react'

/** Alterna entre la gráfica y su versión en tabla (accesible y fácil de copiar). */
export function useTableToggle() {
  const [showTable, setShowTable] = useState(false)
  const toggle: ReactNode = (
    <button
      className="rounded-md px-2 py-1 text-xs text-ink-2 hover:bg-hover hover:text-ink"
      onClick={() => setShowTable((v) => !v)}
      aria-pressed={showTable}
    >
      {showTable ? '📈 Ver gráfica' : '📋 Ver tabla'}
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
                <td key={i} className={`py-1.5 ${i > 0 ? 'text-right tabular' : ''}`}>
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
