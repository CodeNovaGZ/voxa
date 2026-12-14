# Voxa 🎙️

> Lleva tus cuentas hablando. Sin formularios, sin tablas, sin términos técnicos.

**Reto 3 — Impacto social.** Voxa es un asistente financiero que se usa con la voz: dices lo que
gastaste, Voxa te lee lo que entendió y te pregunta antes de guardar. Así, llevar el control del dinero
deja de exigir saber usar una app.

## El problema

Registrar los gastos del mes es una tarea digital que mucha gente abandona o ni siquiera empieza. Las
apps de finanzas están hechas de formularios, menús, categorías y gráficas, y dejan por fuera a:

- personas con **discapacidad visual o motriz**, para quienes llenar un formulario en el celular es lento o imposible;
- **adultos mayores** y personas con poca experiencia digital;
- quien no se siente cómodo con términos financieros o con leer tablas.

Sin registro no hay control, y sin control llegan las deudas.

## Pruébalo

**Panel web:** https://main.d6r9e80nzw7k4.amplifyapp.com

Cuenta de demostración con un mes de gastos y presupuestos ya cargados (sirve en la app y en el panel web):

| Correo | Contraseña |
|---|---|
| `demo@voxa.app` | `VoxaXpWTEf6e7W7` |

Es una cuenta compartida, solo con datos de prueba. Si alguien la desordena, `backend/scripts/seed-demo.mjs`
la restaura (ver más abajo).

## La solución: hablar en lugar de llenar formularios

| En una app de finanzas típica | Con Voxa |
|---|---|
| Abrir la app, buscar "nuevo gasto", escribir el monto, elegir categoría, elegir fecha, guardar | "Gasté 20 mil en taxi" |
| Revisar una tabla para saber cuánto llevas | "¿Cuánto llevo en comida?" |
| Buscar el movimiento, abrirlo, editarlo | "No, el taxi fueron 18 mil" |
| Configurar presupuestos en un formulario | "Pon 300 mil para comida y 100 mil para transporte" |

### Cómo guía Voxa paso a paso

1. **Escucha.** Un solo botón grande para hablar. También se pueden decir varios gastos en una frase.
2. **Repite lo que entendió, en voz alta.** "Entendí dos gastos: $20.000 en taxi y $8.000 en café. ¿Los registro?"
3. **Pregunta antes de actuar.** Si dijiste varios gastos o falta un dato, Voxa pregunta ("¿De cuánto quieres
   el presupuesto de salud?") y recuerda tu respuesta. Confirmas diciendo "sí" o tocando *Guardar*.
4. **Equivocarse no es un problema.** "Cancela ese gasto", "borra los últimos dos", "no, fueron 18 mil".
5. **Nunca dice algo que no pasó.** El backend guarda primero y redacta el mensaje después: si algo no se
   guardó, Voxa no dice "listo".

### Pensado para más personas

- **Voz de ida y vuelta:** Voxa habla cada respuesta (los montos se leen como "20.000 pesos").
- **Lectores de pantalla:** botones con etiqueta y rol; el botón del micrófono dice qué va a pasar ("Toca para hablar", "Toca para interrumpir").
- **Lenguaje simple:** respuestas cortas, de tú, sin jerga financiera.
- **Visual:** contraste revisado, tema claro, oscuro o el del sistema, y respeto por "reducir movimiento".
- **Para quien acompaña:** un panel web con los mismos datos, para que un familiar o cuidador pueda revisar y ayudar.
- **Seguridad:** cada persona tiene su cuenta; nadie ve los datos de otro.

## Qué incluye

**App móvil (Android):** registrar, corregir, consultar y borrar gastos por voz (uno o varios); crear,
consultar y borrar presupuestos por voz; saludo con tu nombre; registro e inicio de sesión.

**Panel web:** dashboard del mes con gráfica de gasto, movimientos, presupuestos, categorías e *insights*
explicados en palabras claras por la IA ("Alimentación es tu mayor gasto del mes…").

## Cómo funciona en AWS

```
App móvil (voz) ──┐                         ┌── Amazon Bedrock (Claude Haiku 4.5)
                  ├── API Gateway ── Lambda ┤     interpreta la frase
Panel web ────────┘   (Cognito valida       └── Amazon DynamoDB
                       la sesión)                 guarda gastos y presupuestos
```

1. La app convierte la voz en texto en el teléfono y la envía a `POST /chat` con la sesión de **Amazon Cognito**.
2. **API Gateway** comprueba la sesión; la **Lambda** toma el usuario del token (nunca del mensaje).
3. **Amazon Bedrock** devuelve la intención en JSON (registrar, consultar, corregir, borrar…); el backend la valida con Zod.
4. La Lambda actúa en **DynamoDB** y solo entonces redacta la respuesta que Voxa dice en voz alta.

| Capa | Tecnología |
|------|-----------|
| App móvil | React Native + Expo (reconocimiento y síntesis de voz en el dispositivo) |
| Panel web | React + TypeScript + Tailwind CSS |
| Cuentas | Amazon Cognito |
| API | Amazon API Gateway |
| Cómputo | AWS Lambda (Node.js 24 + TypeScript) |
| IA | Amazon Bedrock (Claude Haiku 4.5) |
| Base de datos | Amazon DynamoDB |
| Hosting del panel | AWS Amplify Hosting |
| Infraestructura | AWS SAM, región `us-east-2` (Ohio) |

## Demo (3 minutos)

1. **Registrar hablando:** "Gasté 20 mil en taxi y 15 mil en almuerzo" → Voxa los lee y pregunta → "sí".
2. **Corregir:** "No, el taxi fueron 18 mil".
3. **Presupuesto guiado:** "Quiero un presupuesto para comida" → "¿De cuánto?" → "300 mil".
4. **Consultar:** "¿Cuánto llevo en comida?"
5. **Panel web:** el familiar que acompaña ve los mismos datos y un *insight* explicado en palabras claras.

## Estructura

```
voxa/
├── apps/
│   ├── mobile/              # React Native + Expo
│   └── web/                 # React + TypeScript
├── backend/
│   ├── functions/
│   │   ├── chat/            # POST /chat: conversación con Bedrock
│   │   ├── transactions/    # /transactions: movimientos
│   │   ├── categories/      # /categories: categorías
│   │   ├── budgets/         # /budgets: presupuestos mensuales
│   │   └── insights/        # /summary e /insights: dashboard e IA
│   ├── lib/                 # Código compartido por las Lambdas (DynamoDB, sesión, fechas)
│   └── infrastructure/      # Plantilla de AWS SAM
└── packages/
    ├── shared/              # Tipos y esquemas Zod compartidos
    ├── auth/                # Cliente de Cognito para la app y la web
    └── tokens/              # Colores y medidas de la marca
```

## Desarrollo

```bash
# Instalar dependencias
npm install

# Backend: compilar y desplegar (si falla por "token" o "Access Denied", correr antes: aws login)
npm run deploy:backend -- --stack-name voxa-dev --region us-east-2 --capabilities CAPABILITY_IAM --resolve-s3 --parameter-overrides Stage=dev

# Web y app: copiar .env.example como .env en apps/web y apps/mobile,
# con los valores de las salidas del despliegue (ApiUrl, UserPoolClientId)
npm run dev:web
npm run dev:mobile

# Publicar el panel web en Amplify (compila con las salidas del despliegue y sube el .zip)
npm run deploy:web
```

Los archivos `.env` no se suben al repositorio.

Restaurar la cuenta de demostración (borra sus datos y vuelve a cargar los de muestra, con la misma contraseña):

```bash
VOXA_DEMO_PASSWORD='VoxaXpWTEf6e7W7' node backend/scripts/seed-demo.mjs
```
