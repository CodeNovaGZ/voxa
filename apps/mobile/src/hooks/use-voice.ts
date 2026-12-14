import { useState } from 'react';
import { useSharedValue } from 'react-native-reanimated';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

import { fixVoxaName } from '@/services/voxa-name';

// Errores que no son fallas reales: el usuario no habló o canceló.
const SILENT_ERRORS = new Set(['no-speech', 'speech-timeout', 'aborted']);

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Necesito permiso para usar el micrófono.',
  'service-not-allowed': 'El reconocimiento de voz no está disponible en este teléfono.',
  'language-not-supported': 'Tu teléfono no reconoce español. Instala el paquete de voz en español de Google.',
  network: 'Sin conexión: el reconocimiento de voz necesita internet.',
  busy: 'El micrófono está ocupado. Intenta de nuevo.',
};

/**
 * Reconocimiento de voz nativo del teléfono (Google en Android).
 * - `transcript`: lo que se va entendiendo mientras hablas (en vivo).
 * - `onFinal`: se llama una vez con la frase completa cuando terminas de hablar.
 */
export function useVoice(onFinal: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Volumen del micrófono (0 a 1) para animar la onda. Es un shared value:
  // se actualiza ~10 veces por segundo sin volver a renderizar la pantalla.
  const volume = useSharedValue(0);

  useSpeechRecognitionEvent('volumechange', (event) => {
    // El valor llega entre -2 (silencio) y 10 (fuerte)
    volume.set(Math.min(Math.max((event.value + 2) / 12, 0), 1));
  });

  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
    setTranscript('');
    setError(null);
  });

  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
    volume.set(0);
  });

  useSpeechRecognitionEvent('result', (event) => {
    // "Voxa" siempre con V, tanto en vivo como en la frase final
    const text = fixVoxaName(event.results[0]?.transcript ?? '');
    setTranscript(text);
    if (event.isFinal && text.trim()) {
      onFinal(text.trim());
      setTranscript('');
    }
  });

  useSpeechRecognitionEvent('error', (event) => {
    console.log('[VOZ] error:', event.error, event.message);
    if (!SILENT_ERRORS.has(event.error)) {
      setError(ERROR_MESSAGES[event.error] ?? 'No pude escucharte. Intenta de nuevo.');
    }
    setIsListening(false);
  });

  const start = async () => {
    const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!permission.granted) {
      setError(ERROR_MESSAGES['not-allowed']);
      return;
    }
    ExpoSpeechRecognitionModule.start({
      lang: 'es-CO',
      interimResults: true, // muestra el texto mientras hablas
      continuous: false, // se detiene solo cuando dejas de hablar
      volumeChangeEventOptions: { enabled: true, intervalMillis: 100 },
      // Pista para el reconocedor: la palabra "Voxa" existe (Android 13+ y iOS)
      contextualStrings: ['Voxa'],
    });
  };

  const stop = () => ExpoSpeechRecognitionModule.stop();

  return { isListening, transcript, error, volume, start, stop };
}
