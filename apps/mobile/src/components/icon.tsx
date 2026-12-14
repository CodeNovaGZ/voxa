import { SymbolView, type SymbolViewProps } from 'expo-symbols';

/**
 * Íconos del sistema: SF Symbols en iOS y Material Symbols en Android/web.
 * Para agregar uno, busca el nombre en https://fonts.google.com/icons (android)
 * y en la app SF Symbols (ios).
 */
export const ICONS = {
  mic: { ios: 'mic.fill', android: 'mic', web: 'mic' },
  stop: { ios: 'stop.fill', android: 'stop', web: 'stop' },
  check: { ios: 'checkmark', android: 'check', web: 'check' },
  close: { ios: 'xmark', android: 'close', web: 'close' },
  edit: { ios: 'pencil', android: 'edit', web: 'edit' },
  wave: { ios: 'waveform', android: 'graphic_eq', web: 'graphic_eq' },
  themeSystem: { ios: 'circle.lefthalf.filled', android: 'brightness_auto', web: 'brightness_auto' },
  themeLight: { ios: 'sun.max', android: 'light_mode', web: 'light_mode' },
  themeDark: { ios: 'moon', android: 'dark_mode', web: 'dark_mode' },
  logout: { ios: 'rectangle.portrait.and.arrow.right', android: 'logout', web: 'logout' },
  FOOD: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  TRANSPORT: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  ENTERTAINMENT: { ios: 'film', android: 'movie', web: 'movie' },
  HEALTH: { ios: 'cross.case', android: 'medical_services', web: 'medical_services' },
  EDUCATION: { ios: 'book', android: 'school', web: 'school' },
  SHOPPING: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' },
  SERVICES: { ios: 'lightbulb', android: 'lightbulb', web: 'lightbulb' },
  OTHER: { ios: 'shippingbox', android: 'inventory_2', web: 'inventory_2' },
  unknown: { ios: 'questionmark.circle', android: 'help', web: 'help' },
} as const satisfies Record<string, SymbolViewProps['name']>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  return <SymbolView name={ICONS[name]} size={size} tintColor={color} />;
}
