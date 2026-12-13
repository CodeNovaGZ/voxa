import { Text, type TextProps } from 'react-native';

import { type, useTheme, type Palette, type TypeVariant } from '@/theme';

interface Props extends TextProps {
  variant?: TypeVariant;
  /** Rol de color del tema (por defecto, ink) */
  color?: keyof Palette;
}

/** Texto de Voxa: siempre con un estilo con nombre y un color del tema. */
export function AppText({ variant = 'body', color = 'ink', style, ...props }: Props) {
  const { c } = useTheme();
  return <Text style={[type[variant], { color: c[color] }, style]} {...props} />;
}
