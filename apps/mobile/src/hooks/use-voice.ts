import { useState } from 'react';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';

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

  useSpeechRecognitionEvent('start', () => {
    setIsListening(true);
    setTranscript('');
    setError(null);
  });

  useSpeechRecognitionEvent('end', () => setIsListening(false));

  useSpeechRecognitionEvent('result', (event) => {
    const text = event.results[0]?.transcript ?? '';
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
    });
  };

  const stop = () => ExpoSpeechRecognitionModule.stop();

  return { isListening, transcript, error, start, stop };
}
