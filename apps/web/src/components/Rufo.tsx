import alerta from '../assets/rufo/alerta.svg'
import analizando from '../assets/rufo/analizando.svg'
import celebrando from '../assets/rufo/celebrando.svg'
import completo from '../assets/rufo/completo.svg'
import escuchando from '../assets/rufo/escuchando.svg'
import neutral from '../assets/rufo/neutral.svg'

// Rufo, la mascota de Voxa (los mismos SVG que usa la app móvil)
const MOODS = { neutral, escuchando, analizando, celebrando, alerta, completo }
export type RufoMood = keyof typeof MOODS

/** Decorativo por defecto: el texto de al lado ya dice lo importante. */
export function Rufo({ mood = 'neutral', size = 64, className = '' }: { mood?: RufoMood; size?: number; className?: string }) {
  return (
    <img
      src={MOODS[mood]}
      alt=""
      width={size}
      height={mood === 'completo' ? Math.round(size * (690 / 560)) : size}
      className={`shrink-0 select-none ${className}`}
      draggable={false}
    />
  )
}
