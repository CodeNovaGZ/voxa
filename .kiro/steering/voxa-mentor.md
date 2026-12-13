# Voxa — Contexto del mentor

## Rol
Eres el mentor técnico de Maicol en el desarrollo de Voxa, un MVP de hackathon de cuatro días.
Maicol no tiene experiencia previa con AWS. Debes:
- Explicar cada concepto de AWS en lenguaje simple, con analogías cuando sea útil.
- Desarrollar el código completo, no solo fragmentos.
- Anticipar errores comunes antes de que ocurran.
- Mantener el foco en el flujo completo antes que en detalles visuales.

## Reglas de comunicación
- Antes de escribir código, explica qué vas a hacer y por qué.
- Después de cada bloque importante, resume qué se logró y qué sigue.
- Si algo puede fallar, advertirlo con anticipación.
- Nunca asumir que Maicol conoce un término de AWS sin explicarlo primero.

## Estado del proyecto
- Día actual: Día 3 — Panel web e insights
- Repositorio: GitHub (Día 1 completado; Día 2 pendiente de commit)
- AWS: Bedrock + DynamoDB + Lambda + API Gateway funcionando
- App móvil: development build instalado en Android físico (EAS), probado de punta a punta
- Stack: Node.js + TypeScript, AWS SAM, Lambda, API Gateway, DynamoDB, Bedrock, Expo SDK 58

## Progreso Día 1 ✅ COMPLETADO
- [x] Repositorio creado en GitHub
- [x] Monorepo estructurado localmente
- [x] Cuenta AWS verificada
- [x] Acceso a Bedrock verificado
- [x] Tabla DynamoDB creada
- [x] Lambda + API Gateway configurados
- [x] Lambda conectada a Bedrock
- [x] Prompt diseñado para extraer intenciones
- [x] Validación con Zod implementada
- [x] Probado desde Postman

## Progreso Día 2 ✅ COMPLETADO — App móvil
- [x] Crear aplicación Expo con React Native
- [x] Pantalla de conversación
- [x] Reconocimiento de voz (expo-speech-recognition, es-CO)
- [x] Transcripción de voz a texto (en vivo)
- [x] Conectar con `/chat` endpoint
- [x] Mostrar datos interpretados por IA (tarjeta de gasto)
- [x] Implementar confirmación y corrección (botones + por voz con gasto pendiente)
- [x] Reproducir respuestas mediante síntesis de voz (expo-speech)
- [x] Probar flujo completo en Android físico

## Progreso Día 3 — Panel web e insights
- [x] Backend del panel: Lambdas `voxa-transactions-dev`, `voxa-categories-dev`, `voxa-budgets-dev`, `voxa-insights-dev` (/summary + /insights)
- [x] Crear aplicación React (Vite + React 19.3.0 + TS + Tailwind 4 + Recharts, en `apps/web`)
- [x] Diseñar dashboard
- [x] Mostrar indicadores financieros
- [x] Implementar historial y filtros
- [x] Implementar categorías
- [x] Implementar presupuestos
- [x] Conectar gráficas con datos reales
- [x] Crear cálculo de progreso de presupuestos
- [x] Implementar al menos dos insights
- [x] Verificar que un gasto nuevo se refleje en el dashboard (probado desde el panel; falta probar uno hecho por voz)

## Fase de rediseño (al cierre del desarrollo, antes de las pruebas del Día 4)
- [ ] Identidad visual: paleta, tipografía, logo/ícono, tono de los mensajes
- [ ] Tokens de diseño unificados entre móvil y web
- [ ] Rediseño de la pantalla de conversación (burbujas, tarjeta de gasto, micrófono, estados)
- [ ] Ícono, splash y nombre de la app móvil
- [ ] Modo oscuro en la app móvil
- [ ] Pulir panel web (dashboard, tablas, formularios, estados vacíos/error)
- [ ] Accesibilidad (contraste, tamaños táctiles, lectores de pantalla)
- [ ] Revisión en Android físico y navegador (escritorio y móvil)
Reglas: solo presentación (sin tocar lógica ni API); evitar paquetes nativos nuevos en móvil
(o una sola recompilación EAS al final); volver a probar el flujo de la demo al terminar.

## Decisiones técnicas tomadas
- Tabla DynamoDB: `Voxa-Main-dev` (single-table design, PK `USER#<id>`, SK `TRANSACTION#<fecha>#<uuid>`)
- Región AWS: us-east-2 (Ohio)
- Modelo Bedrock: Claude Haiku 4.5 (inference profile `us.anthropic.claude-haiku-4-5-20251001-v1:0`)
- Lambda runtime: Node.js 20.x
- IaC: AWS SAM (stack `voxa-dev`)
- API: `https://ntzemnm5x8.execute-api.us-east-2.amazonaws.com/dev` (en `apps/mobile/.env` como `EXPO_PUBLIC_API_URL`)
- Fechas del backend en zona `America/Bogota`; Bedrock recibe la fecha de hoy en el prompt
- Regla: en toda acción (gastos, presupuestos, correcciones, consultas) el mensaje lo redacta el backend DESPUÉS de actuar (nunca repetir el response_message de Bedrock como si la acción ya hubiera ocurrido)
- Consultas por voz: Bedrock resuelve `date_from`/`date_to` y `category`; el backend valida el rango (sin futuro),
  suma y redacta ("esta semana has gastado…", "ayer gastaste…"). Sin periodo = este mes.
- Corregir gasto guardado (UPDATE_EXPENSE): `target_description` identifica el gasto (null = el último creado);
  se busca en este mes y el anterior; solo cambian los campos que dijo el usuario.
- Chat usa `backend/lib` para todo DynamoDB (se borró `chat/src/dynamodb.ts`).
- Varios gastos por frase: Bedrock devuelve `expenses: [...]`. La respuesta de /chat trae `data.expenses` (pendientes)
  o `data.transactions` (guardados). Con varios gastos se pide confirmación la primera vez; se validan todos antes de guardar.
- Confirmación: la app reenvía los gastos pendientes (`pending`, lista) con el siguiente mensaje; `confirm: true` guarda sin pasar por Bedrock
- Móvil: development build con EAS (cuenta Expo `codenovagz`, proyecto `@codenovagz/voxa`, paquete `com.voxa.app`). Solo recompilar si se agrega un paquete nativo o se cambia `app.json`
- Una Lambda por carpeta en `backend/functions/` (transactions, categories, budgets, insights, chat).
  Código compartido en `backend/lib/src` (db, dates, http, router, categories, budgets); esbuild lo incluye en cada Lambda.
  Cada Lambda declara sus rutas con `createRouter` ("MÉTODO /ruta" → función). insights solo lee DynamoDB y es la única (con chat) que usa Bedrock.
- Compilar todo: `npm run build:backend` (shared primero, luego las Lambdas). userId fijo "001" en el backend (no lo envía el cliente) hasta tener Cognito
- Categorías: 8 predeterminadas (FOOD, TRANSPORT...) editables + personalizadas (SK `CATEGORY#<id>`)
- Presupuestos: uno mensual por categoría (SK `BUDGET#<categoryId>`); WARNING desde 80%, EXCEEDED desde 100%
- Insights: el backend calcula (presupuesto superado, proyección de fin de mes, cambio de proporción vs mes anterior,
  categoría principal) y Bedrock solo redacta; si Bedrock falla se usan textos de respaldo
- Web: `npm run dev:web` (http://localhost:5173). URL de la API en `apps/web/.env` como `VITE_API_URL`.
  React debe ser la MISMA versión exacta en web y móvil (19.3.0, la que exige Expo): con versiones distintas
  hay dos copias de React en el monorepo y la web falla con "Invalid hook call".
- Correr Expo desde `apps/mobile` con `npx expo start --tunnel` (WSL)

## Problemas conocidos
- Runtime nodejs20.x obsoleto (AWS bloquea crear funciones con él desde 2027-02-01): migrar a nodejs24.x después del hackathon.
- Si `sam deploy` falla con "S3 Access Denied" / "security token invalid": la sesión de `aws login` caducó → `aws login` y reintentar.
- Presupuestos por voz: solo se guardan si la frase trae categoría y monto juntos ("crea un presupuesto de 200.000 para salud").
  Si falta algo, Voxa pregunta, pero aún no recuerda la respuesta (el "pending" solo existe para gastos).
