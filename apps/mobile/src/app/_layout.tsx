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
import { useEffect } from 'react';

import { useTheme } from '@/theme';

// El splash se queda hasta que carguen las fuentes (así no se ve un salto de letra).
SplashScreen.preventAutoHideAsync();

// Voxa tiene una sola pantalla (el chat), sin pestañas ni encabezado de navegación.
export default function RootLayout() {
  const { c, dark } = useTheme();
  const [loaded, fontError] = useFonts({ Onest_400Regular, Onest_500Medium, Onest_600SemiBold, Onest_700Bold });
  const ready = loaded || !!fontError; // si la fuente falla, seguimos con la del sistema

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
      <Stack screenOptions={{ headerShown: false, title: 'Voxa', contentStyle: { backgroundColor: c.page } }} />
    </>
  );
}
