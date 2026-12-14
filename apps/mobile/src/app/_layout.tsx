import {
  Onest_400Regular,
  Onest_500Medium,
  Onest_600SemiBold,
  Onest_700Bold,
  useFonts,
} from '@expo-google-fonts/onest';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';

import { auth, useSession } from '@/services/auth';
import { loadTheme } from '@/services/theme';
import { useTheme } from '@/theme';

// El splash se queda hasta que carguen las fuentes (así no se ve un salto de letra).
SplashScreen.preventAutoHideAsync();

// Voxa: el chat (con sesión) o las pantallas de acceso (sin sesión). Sin pestañas ni encabezado.
export default function RootLayout() {
  const { c, dark } = useTheme();
  const [loaded, fontError] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold });
  const session = useSession();
  const [sessionLoaded, setSessionLoaded] = useState(false);
  // Si la fuente falla, seguimos con la del sistema
  const ready = (loaded || !!fontError) && sessionLoaded;

  // Leer la sesión y el tema guardados antes de quitar el splash
  // (así no se ve el login ni el tema equivocado un instante)
  useEffect(() => {
    Promise.all([auth.load(), loadTheme()]).finally(() => setSessionLoaded(true));
  }, []);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  // La ventana nativa (detrás de la app: barras del sistema, teclado, transiciones)
  // usa el mismo fondo que la web, y cambia con el modo claro/oscuro.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.page);
  }, [c.page]);

  if (!ready) return null;

  return (
    <>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, title: 'Voxa', contentStyle: { backgroundColor: c.page } }}>
        {/* Con sesión: el chat. Sin sesión: acceso. Al iniciar o cerrar sesión, cambia solo. */}
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="index" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
