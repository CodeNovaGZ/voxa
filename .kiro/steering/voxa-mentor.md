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
- [ ] Crear aplicación React
- [ ] Diseñar dashboard
- [ ] Mostrar indicadores financieros
- [ ] Implementar historial y filtros
- [ ] Implementar categorías
- [ ] Implementar presupuestos
- [ ] Conectar gráficas con datos reales
- [ ] Crear cálculo de progreso de presupuestos
- [ ] Implementar al menos dos insights
- [ ] Verificar que un gasto nuevo se refleje en el dashboard

## Decisiones técnicas tomadas
- Tabla DynamoDB: `Voxa-Main-dev` (single-table design, PK `USER#<id>`, SK `TRANSACTION#<fecha>#<uuid>`)
- Región AWS: us-east-2 (Ohio)
- Modelo Bedrock: Claude Haiku 4.5 (inference profile `us.anthropic.claude-haiku-4-5-20251001-v1:0`)
- Lambda runtime: Node.js 20.x
- IaC: AWS SAM (stack `voxa-dev`)
- API: `https://ntzemnm5x8.execute-api.us-east-2.amazonaws.com/dev` (en `apps/mobile/.env` como `EXPO_PUBLIC_API_URL`)
- Fechas del backend en zona `America/Bogota`; Bedrock recibe la fecha de hoy en el prompt
- Confirmación: la app reenvía el gasto pendiente (`pending`) con el siguiente mensaje; `confirm: true` guarda sin pasar por Bedrock
- Móvil: development build con EAS (cuenta Expo `codenovagz`, proyecto `@codenovagz/voxa`, paquete `com.voxa.app`). Solo recompilar si se agrega un paquete nativo o se cambia `app.json`
- Correr Expo desde `apps/mobile` con `npx expo start --tunnel` (WSL)

## Problemas conocidos
- `sam deploy` falla con las credenciales de `aws login` (CloudFormation: "S3 Access Denied" / "security token invalid").
  Para cambios solo de código: `npm run build` en la función + `aws lambda update-function-code`.
  Para cambios de plantilla: renovar sesión con `aws login` y reintentar `sam deploy`.
- El stack de CloudFormation tiene un CodeUri anterior al código real de la Lambda; el próximo `sam deploy` exitoso lo sincroniza.
- Pendiente (P1): registrar varios gastos en una sola frase ("32.000 en gasolina y 18.000 en almuerzo"), usado en el guion de la demo.
