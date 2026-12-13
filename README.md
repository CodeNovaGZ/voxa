# Voxa 🎙️

> Registra tus gastos hablando. Entiende tu dinero con inteligencia.

Asistente financiero personal conversacional por voz, conectado a un panel web de administración e inteligencia financiera.

## Estructura

```
voxa/
├── apps/
│   ├── mobile/              # React Native + Expo
│   └── web/                 # React + TypeScript
├── backend/
│   ├── functions/
│   │   ├── chat/            # POST /chat: conversación con Bedrock
│   │   ├── transactions/    # /transactions: CRUD de movimientos
│   │   ├── categories/      # /categories: categorías
│   │   ├── budgets/         # /budgets: presupuestos mensuales
│   │   └── insights/        # /summary e /insights: dashboard e IA
│   ├── lib/                 # Código compartido por las Lambdas (DynamoDB, fechas, router)
│   └── infrastructure/      # AWS SAM template
├── packages/
│   └── shared/              # Tipos y esquemas Zod compartidos
└── docs/
    ├── architecture.md
    └── demo.md
```

## Stack

| Capa | Tecnología |
|------|-----------|
| App móvil | React Native + Expo |
| App web | React + TypeScript + Tailwind CSS |
| Backend | Node.js + TypeScript |
| API | Amazon API Gateway |
| Cómputo | AWS Lambda |
| IA | Amazon Bedrock (Claude Haiku 4.5) |
| Base de datos | Amazon DynamoDB |
| Infraestructura | AWS SAM |
| Hosting web | AWS Amplify |

## Región AWS

`us-east-2` (Ohio)

## Desarrollo

```bash
# Instalar dependencias
npm install

# Compilar el backend (shared + todas las Lambdas, con esbuild)
npm run build:backend

# Compilar y desplegar (si falla por "token"/"Access Denied", correr antes: aws login)
npm run deploy:backend -- --stack-name voxa-dev --region us-east-2 --capabilities CAPABILITY_IAM --resolve-s3 --parameter-overrides Stage=dev
```
