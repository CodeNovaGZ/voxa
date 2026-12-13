import * as Speech from 'expo-speech';

// Prepara el texto para que suene natural en voz alta:
// "$ 32.000" -> "32.000 pesos" (si no, Android puede leer "dólares").
function toSpokenText(text: string): string {
  return text.replace(/\$\s?(\d[\d.]*)/g, '$1 pesos');
}

/** Voxa lee el texto en voz alta (corta lo que estuviera diciendo antes). */
export function say(text: string) {
  Speech.stop();
  Speech.speak(toSpokenText(text), {
    language: 'es-CO',
    rate: 1.05,
  });
}

/** Detiene la voz de Voxa (por ejemplo, al empezar a escuchar al usuario). */
export function stopSpeaking() {
  Speech.stop();
}
