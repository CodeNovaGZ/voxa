import { Image } from 'expo-image';

// Rufo, la mascota de Voxa. Cada estado de ánimo es un SVG (se dibuja con expo-image).
const MOODS = {
  neutral: require('@/assets/rufo/neutral.svg'),
  escuchando: require('@/assets/rufo/escuchando.svg'),
  analizando: require('@/assets/rufo/analizando.svg'),
  celebrando: require('@/assets/rufo/celebrando.svg'),
  alerta: require('@/assets/rufo/alerta.svg'),
  completo: require('@/assets/rufo/completo.svg'),
} as const;

export type RufoMood = keyof typeof MOODS;

const LABEL: Record<RufoMood, string> = {
  neutral: 'Rufo',
  escuchando: 'Rufo escuchando',
  analizando: 'Rufo pensando',
  celebrando: 'Rufo celebrando',
  alerta: 'Rufo preocupado',
  completo: 'Rufo, la mascota de Voxa',
};

/** `size` es el ancho; `completo` (cuerpo entero) es más alto que ancho. */
export function Rufo({ mood = 'neutral', size = 40, decorative = false }: { mood?: RufoMood; size?: number; decorative?: boolean }) {
  const height = mood === 'completo' ? size * (690 / 560) : size;
  return (
    <Image
      source={MOODS[mood]}
      style={{ width: size, height }}
      contentFit="contain"
      // Cambio de cara: fundido corto, sin mover nada
      transition={150}
      alt={decorative ? '' : LABEL[mood]}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
    />
  );
}
