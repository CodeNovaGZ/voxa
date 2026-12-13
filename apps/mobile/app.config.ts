import type { ConfigContext, ExpoConfig } from 'expo/config';

// Variantes de la app (se elige con la variable APP_VARIANT, definida en eas.json):
// - development: APK de desarrollo, carga el JavaScript desde tu PC (npx expo start).
// - preview:     APK independiente, con el JavaScript adentro. Es el de la demo.
// Tienen identificadores distintos para poder instalar las dos en el mismo teléfono.
const IS_PREVIEW = process.env.APP_VARIANT === 'preview';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: IS_PREVIEW ? 'Voxa' : 'Voxa Dev',
  slug: config.slug ?? 'voxa',
  android: {
    ...config.android,
    package: IS_PREVIEW ? 'com.voxa.app.preview' : 'com.voxa.app',
  },
  ios: {
    ...config.ios,
    bundleIdentifier: IS_PREVIEW ? 'com.voxa.app.preview' : 'com.voxa.app',
  },
});
