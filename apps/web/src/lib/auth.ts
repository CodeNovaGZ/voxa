import { useSyncExternalStore } from 'react'
import { createAuthClient, type Session } from '@voxa/auth'

// Sesión de Cognito para el panel web. Se guarda en localStorage para no pedir la
// contraseña cada vez que se abre el panel (mejora futura: cookie httpOnly desde un backend).
const KEY = 'voxa.session'

export const auth = createAuthClient({
  region: import.meta.env.VITE_COGNITO_REGION ?? 'us-east-2',
  clientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? '',
  storage: {
    get: async () => localStorage.getItem(KEY),
    set: async (value) => localStorage.setItem(KEY, value),
    remove: async () => localStorage.removeItem(KEY),
  },
})

/** Sesión actual; el componente se vuelve a dibujar al iniciar o cerrar sesión. */
export function useSession(): Session | null {
  return useSyncExternalStore(auth.subscribe, () => auth.session)
}
