# Voxa — App móvil

Asistente financiero por voz: hablas, Voxa interpreta el gasto con Amazon Bedrock,
te lo muestra para confirmar y lo guarda en DynamoDB.

**Stack:** Expo SDK 58 + React Native + TypeScript + Expo Router.

## Variantes de la app

| Variante | Nombre en el teléfono | Paquete | Para qué |
|----------|----------------------|---------|----------|
| `development` | Voxa Dev | `com.voxa.app` | Programar: carga el JavaScript desde tu PC |
| `preview` | Voxa | `com.voxa.app.preview` | Demo y uso real: el JavaScript va dentro del APK |

La variante se elige con `APP_VARIANT` (ver `app.config.ts` y `eas.json`).
Se pueden instalar las dos a la vez.

## Desarrollo (APK de desarrollo)

```bash
# 1. URL de la API (solo la primera vez)
cp .env.example .env

# 2. Servidor de desarrollo (WSL necesita --tunnel)
npx expo start --tunnel
```

Abre **Voxa Dev** en el teléfono y escanea el QR con la cámara.

Solo hay que **recompilar** el APK de desarrollo si agregas un paquete con código
nativo o cambias `app.json` / `app.config.ts`:

```bash
npx eas-cli@latest build --profile development --platform android
```

## APK independiente (sin servidor)

```bash
npx eas-cli@latest build --profile preview --platform android
```

Instala el APK desde el enlace que entrega EAS. Funciona sin tu PC: solo necesita
internet para hablar con la API en AWS. Cada cambio de código requiere una nueva
compilación.

> `.env` no se sube a EAS (está en `.gitignore`); por eso la URL de la API del perfil
> `preview` está en `eas.json`.

## Estructura

```
src/
├── app/
│   ├── _layout.tsx        Raíz de la navegación (una sola pantalla, sin encabezado)
│   └── index.tsx          Pantalla de conversación
├── components/
│   └── expense-card.tsx   Tarjeta con uno o varios gastos, confirmar / cancelar
├── hooks/
│   └── use-voice.ts       Reconocimiento de voz (expo-speech-recognition, es-CO)
└── services/
    ├── api.ts             Cliente de POST /chat
    └── speech.ts          Respuestas habladas (expo-speech)
```

## Qué se puede decir

- "Gasté 32.000 en gasolina y 18.000 en almuerzo"
- "Ayer gasté 15.000 en taxi"
- "¿Cuánto he gastado este mes?"
- "Crea un presupuesto de 300.000 para alimentación"
- "¿Cuánto me queda para transporte?"

Cuando Voxa pide confirmación: "sí", "el almuerzo fueron 20.000", "quita el segundo" o "cancela".
