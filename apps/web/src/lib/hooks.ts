import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { currentMonth } from './format'

/**
 * Carga datos de la API. Al recargar mantiene los datos anteriores en pantalla
 * (sin parpadeos) y marca `loading` mientras llega la nueva respuesta.
 */
export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[]) {
  const [version, setVersion] = useState(0)
  // Clave de la petición actual: si la última respuesta es de otra clave, estamos cargando
  const key = JSON.stringify([...deps, version])
  const [result, setResult] = useState<{ key: string | null; data: T | null; error: string | null }>({
    key: null,
    data: null,
    error: null,
  })

  useEffect(() => {
    let cancelled = false
    fetcher()
      .then((data) => !cancelled && setResult({ key, data, error: null }))
      .catch((err: Error) => !cancelled && setResult((prev) => ({ key, data: prev.data, error: err.message })))
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const reload = useCallback(() => setVersion((v) => v + 1), [])
  return { data: result.data, error: result.error, loading: result.key !== key, reload }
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
