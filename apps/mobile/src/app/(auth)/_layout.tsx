import { Stack } from 'expo-router';

import { useTheme } from '@/theme';

// Pantallas de acceso: iniciar sesión, crear cuenta y activar con el código del correo.
export default function AuthLayout() {
  const { c } = useTheme();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.page } }} />;
}
