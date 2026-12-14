// Tema de Voxa para el móvil. Los valores vienen de @voxa/tokens (los mismos que usa la web).
import { useColorScheme, type TextStyle } from 'react-native';
import tokens from '@voxa/tokens';
import { useThemeChoice } from '@/services/theme';

export type Palette = typeof tokens.color.light;

export const space = tokens.space;
export const radius = tokens.radius;
export const motion = tokens.motion;
export const font = tokens.font;

/** Colores del modo actual (claro u oscuro, según el teléfono). */
export function useTheme() {
  // La elección del botón de tema manda; "system" sigue al teléfono o al navegador.
  // (En la web Appearance.setColorScheme no existe, por eso se lee la elección aquí.)
  const choice = useThemeChoice();
  const system = useColorScheme();
  const dark = (choice === 'system' ? system : choice) === 'dark';
  return { c: (dark ? tokens.color.dark : tokens.color.light) as Palette, dark };
}

/** Estilos de texto con nombre: las pantallas nunca escriben fontSize a mano. */
export const type = {
  caption: { fontFamily: font.medium, fontSize: tokens.type.caption.size, lineHeight: tokens.type.caption.line },
  footnote: { fontFamily: font.regular, fontSize: tokens.type.footnote.size, lineHeight: tokens.type.footnote.line },
  body: { fontFamily: font.regular, fontSize: tokens.type.body.size, lineHeight: tokens.type.body.line },
  label: { fontFamily: font.semibold, fontSize: tokens.type.footnote.size, lineHeight: tokens.type.footnote.line },
  headline: { fontFamily: font.semibold, fontSize: tokens.type.headline.size, lineHeight: tokens.type.headline.line },
  title: { fontFamily: font.bold, fontSize: tokens.type.title.size, lineHeight: tokens.type.title.line, letterSpacing: -0.3 },
  // Monto principal de una tarjeta (en listas se agrega fontVariant tabular-nums)
  amount: {
    fontFamily: font.bold,
    fontSize: tokens.type.amount.size,
    lineHeight: tokens.type.amount.line,
    letterSpacing: -0.8,
    fontVariant: ['proportional-nums'], // Onest trae cifras de ancho fijo: aquí se ven mejor proporcionales
  },
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;
