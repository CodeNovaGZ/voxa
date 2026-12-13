import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Voxa tiene una sola pantalla (el chat), sin pestañas ni encabezado de navegación.
export default function RootLayout() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </>
  );
}
