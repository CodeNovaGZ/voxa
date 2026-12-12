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
│   │   ├── chat/            # Procesa conversaciones con Bedrock
│   │   ├── transactions/    # CRUD de movimientos
│   │   ├── categories/      # CRUD de categorías
│   │   ├── budgets/         # CRUD de presupuestos
│   │   └── insights/        # Generación de insights con IA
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

# Desplegar backend
cd backend/infrastructure && sam deploy --guided
```
