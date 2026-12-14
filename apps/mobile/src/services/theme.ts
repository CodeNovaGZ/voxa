import { useSyncExternalStore } from 'react';
import { Appearance, Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

// Tema de la app: "system" sigue al teléfono; "light"/"dark" lo fijan.
// Appearance.setColorScheme cambia lo que devuelve useColorScheme en toda la app
// (y la ventana nativa), así que los colores del tema cambian solos.
export type ThemeChoice = 'system' | 'light' | 'dark';

const KEY = 'voxa.theme';
// La elección se recuerda con SecureStore si el build lo trae; si no, dura mientras la app esté abierta
const hasSecureStore = requireOptionalNativeModule('ExpoSecureStore') != null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const native = hasSecureStore ? (require('expo-secure-store') as typeof import('expo-secure-store')) : null;
// En el navegador, localStorage (misma forma de uso que SecureStore)
const store =
  Platform.OS === 'web'
    ? {
        getItemAsync: async (k: string) => localStorage.getItem(k),
        setItemAsync: async (k: string, v: string) => localStorage.setItem(k, v),
        deleteItemAsync: async (k: string) => localStorage.removeItem(k),
      }
    : native;

let current: ThemeChoice = 'system';
const listeners = new Set<() => void>();

function apply(choice: ThemeChoice) {
  current = choice;
  // En el teléfono también cambia la ventana nativa (teclado, diálogos); en la web no existe
  if (Platform.OS !== 'web') Appearance.setColorScheme(choice === 'system' ? 'unspecified' : choice);
  listeners.forEach((l) => l());
}

/** Lee la elección guardada (al abrir la app, antes de quitar el splash). */
export async function loadTheme() {
  try {
    const saved = await store?.getItemAsync(KEY);
    if (saved === 'light' || saved === 'dark') apply(saved);
  } catch {
    // Sin tema guardado: sigue al sistema
  }
}

export function setTheme(choice: ThemeChoice) {
  apply(choice);
  if (choice === 'system') store?.deleteItemAsync(KEY).catch(() => {});
  else store?.setItemAsync(KEY, choice).catch(() => {});
}

/** Siguiente opción del botón del encabezado: sistema → claro → oscuro → sistema. */
export const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = { system: 'light', light: 'dark', dark: 'system' };

export function useThemeChoice(): ThemeChoice {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
