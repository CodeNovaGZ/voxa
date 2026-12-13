// El reconocimiento de voz en español no distingue V de B: "Voxa" puede llegar como
// "Boxa", "Boza", "Voza"… Aquí se corrige antes de mostrar la frase y de enviarla.

// Variantes que no son palabras reales: se corrigen siempre
const ALWAYS = /\b(?:boxa|boksa|bocsa|boza|voza|vosa|voksa|vocsa|box a)\b/gi;

// "Bosa" es también una localidad de Bogotá ("un taxi a Bosa"): solo se corrige
// cuando le hablas a Voxa, al inicio de la frase o después de un saludo.
const CALLED = /(^|\b(?:hola|oye|oiga|hey|ey|gracias|ok|okey|listo)[,\s]+)bosa\b/gi;

/** Escribe siempre "Voxa" con V en lo que entendió el reconocedor de voz. */
export function fixVoxaName(text: string): string {
  return text.replace(ALWAYS, 'Voxa').replace(CALLED, (_m, before: string) => `${before}Voxa`);
}
