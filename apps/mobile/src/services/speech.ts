import { useSyncExternalStore } from 'react';
import * as Speech from 'expo-speech';

// Prepara el texto para que suene natural en voz alta:
// "$ 32.000" -> "32.000 pesos" (si no, Android puede leer "dólares").
function toSpokenText(text: string): string {
  // Solo los grupos de miles ("15.000"), sin tragarse el punto final de la frase
  return text.replace(/\$\s?(\d{1,3}(?:\.\d{3})*)/g, '$1 pesos');
}

// ¿Voxa está hablando? Lo usa la pantalla para mostrar la onda de "hablando".
let speaking = false;
const listeners = new Set<() => void>();
function setSpeaking(value: boolean) {
  if (speaking === value) return;
  speaking = value;
  listeners.forEach((l) => l());
}

export function useIsSpeaking(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => speaking,
  );
}

/** Voxa lee el texto en voz alta (corta lo que estuviera diciendo antes). */
export function say(text: string) {
  Speech.stop();
  Speech.speak(toSpokenText(text), {
    language: 'es-CO',
    rate: 1.05,
    onStart: () => setSpeaking(true),
    onDone: () => setSpeaking(false),
    onStopped: () => setSpeaking(false),
    onError: () => setSpeaking(false),
  });
}

/** Detiene la voz de Voxa (por ejemplo, al empezar a escuchar al usuario). */
export function stopSpeaking() {
  Speech.stop();
  setSpeaking(false);
}
