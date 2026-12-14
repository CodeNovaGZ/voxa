import { useSyncExternalStore } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { createAuthClient, type Session, type SessionStorage } from '@voxa/auth';

// ─── Dónde se guarda la sesión ────────────────────────────────────────────────
// expo-secure-store guarda cifrado en el teléfono (Keystore en Android). Es un módulo
// nativo: el APK de desarrollo anterior no lo trae, y se agrega en la próxima compilación EAS.
// Mientras tanto, la sesión vive en memoria (hay que iniciar sesión al abrir la app).
const hasSecureStore = requireOptionalNativeModule('ExpoSecureStore') != null;

const KEY = 'voxa.session';
// SecureStore puede rechazar valores de más de ~2 KB y la sesión (con el token de
// renovación) es más larga: la guardamos en partes.
const CHUNK = 1800;

function secureStorage(): SessionStorage {
  // require (y no import) para no cargar el módulo nativo si no existe
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const SecureStore = require('expo-secure-store') as typeof import('expo-secure-store');
  const countKey = `${KEY}.parts`;
  const partKey = (i: number) => `${KEY}.${i}`;

  const remove = async () => {
    const count = Number((await SecureStore.getItemAsync(countKey)) ?? 0);
    for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(partKey(i));
    await SecureStore.deleteItemAsync(countKey);
  };

  return {
    async get() {
      const count = Number((await SecureStore.getItemAsync(countKey)) ?? 0);
      if (!count) return null;
      const parts: string[] = [];
      for (let i = 0; i < count; i++) parts.push((await SecureStore.getItemAsync(partKey(i))) ?? '');
      return parts.join('');
    },
    async set(value) {
      await remove();
      const parts = value.match(new RegExp(`.{1,${CHUNK}}`, 'gs')) ?? [];
      for (const [i, part] of parts.entries()) await SecureStore.setItemAsync(partKey(i), part);
      await SecureStore.setItemAsync(countKey, String(parts.length));
    },
    remove,
  };
}

function memoryStorage(): SessionStorage {
  let value: string | null = null;
  return {
    get: async () => value,
    set: async (v) => {
      value = v;
    },
    remove: async () => {
      value = null;
    },
  };
}

// En el navegador (versión web de la app) la sesión vive en localStorage, como en el panel web,
// para que recargar la página no cierre la sesión. Clave distinta a la del panel: son apps separadas.
function browserStorage(): SessionStorage {
  const key = 'voxa.app.session';
  return {
    get: async () => localStorage.getItem(key),
    set: async (v) => localStorage.setItem(key, v),
    remove: async () => localStorage.removeItem(key),
  };
}

const isWeb = Platform.OS === 'web';

if (!hasSecureStore && !isWeb) {
  console.log('[AUTH] Este build no trae expo-secure-store: la sesión se guarda solo en memoria.');
}

export const auth = createAuthClient({
  region: process.env.EXPO_PUBLIC_COGNITO_REGION ?? 'us-east-2',
  clientId: process.env.EXPO_PUBLIC_COGNITO_CLIENT_ID ?? '',
  storage: isWeb ? browserStorage() : hasSecureStore ? secureStorage() : memoryStorage(),
});

/** Sesión actual; la pantalla se vuelve a dibujar al iniciar o cerrar sesión. */
export function useSession(): Session | null {
  return useSyncExternalStore(auth.subscribe, () => auth.session);
}

// Contraseña recién escrita en el registro, para entrar solo al activar la cuenta.
// Vive únicamente en memoria (nunca en la URL ni en disco) y se borra al usarla.
let pendingPassword: string | null = null;
export const pending = {
  set: (password: string) => {
    pendingPassword = password;
  },
  take: () => {
    const value = pendingPassword;
    pendingPassword = null;
    return value;
  },
};
