import { useState } from 'react'
import type { Summary } from '../lib/api'
import { cop } from '../lib/format'
import { CategoryLabel } from './ui'

type Row = Summary['byCategory'][number]

/**
 * Gasto por categoría: barras horizontales ordenadas de mayor a menor, en un solo
 * color (comparar longitudes es más preciso que comparar porciones de una torta).
 */
export function CategoryBars({ rows }: { rows: Row[] }) {
  const [hovered, setHovered] = useState<string | null>(null)
  const max = Math.max(...rows.map((r) => r.total), 1)

  return (
    <ul className="space-y-1">
      {rows.map((row) => (
        <li
          key={row.categoryId}
          className={`grid grid-cols-[minmax(7rem,10rem)_1fr_auto] items-center gap-3 rounded-md px-1 py-1.5 text-sm ${
            hovered === row.categoryId ? 'bg-hover' : ''
          }`}
          onMouseEnter={() => setHovered(row.categoryId)}
          onMouseLeave={() => setHovered(null)}
          title={`${row.name}: ${cop(row.total)} (${row.percent}% del total)`}
          tabIndex={0}
          aria-label={`${row.name}: ${cop(row.total)}, ${row.percent}% del total`}
        >
          <span className="truncate">
            <CategoryLabel name={row.name} color={row.color} icon={row.icon} />
          </span>
          <span className="h-3">
            <span
              className="block h-full rounded-r-[4px]"
              style={{
                width: `${Math.max((row.total / max) * 100, 1)}%`,
                backgroundColor: 'var(--series-1)',
                opacity: hovered && hovered !== row.categoryId ? 0.55 : 1,
              }}
            />
          </span>
          <span className="text-right font-medium tabular">
            {cop(row.total)}
            <span className="ml-2 text-xs font-normal text-ink-2">{Math.round(row.percent)}%</span>
          </span>
        </li>
      ))}
    </ul>
  )
}
