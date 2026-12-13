import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { currentMonth } from './format'

/**
 * Carga datos de la API. Al recargar mantiene los datos anteriores en pantalla
 * (sin parpadeos) y marca `loading` mientras llega la nueva respuesta.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetcher()
      .then((result) => {
        if (cancelled) return
        setData(result)
        setError(null)
      })
      .catch((err: Error) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data, error, loading, reload }
}

/** Mes seleccionado, guardado en la URL (?month=2026-12) para compartir el enlace. */
export function useMonth(): [string, (month: string) => void] {
  const [params, setParams] = useSearchParams()
  const month = params.get('month') ?? currentMonth()
  const setMonth = (value: string) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      if (value === currentMonth()) next.delete('month')
      else next.set('month', value)
      return next
    })
  return [month, setMonth]
}
