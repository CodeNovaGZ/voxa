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
- [x] Identidad visual: paleta de Rufo (mascota zorro). Tinta #1B1F4B = marca y texto; Zorro #FF6B35 = micrófono/acción (en oscuro, botones naranja); Índigo #4B3FE4 = solo "escuchando" y gráficas; Menta #3DDC97 = guardado. Letra Onest, tono de tú
- [x] Tokens de diseño unificados: `packages/tokens/tokens.json` (fuente única). Móvil lo importa en `src/theme`; la web usa `tokens.css` generado con `npm run build -w packages/tokens`
- [x] Rediseño de la pantalla de conversación (burbujas, tarjeta de gasto, micrófono con onda según volumen, estados escuchando/pensando/hablando)
- [x] Ícono, splash, ícono adaptativo y monocromo (generado desde Rufo) en app.json; favicon + manifest en la web. Fuente original: `voxa-assets/`. FALTA la compilación EAS preview para verlos en el teléfono
- [x] Rufo en la app: cara del encabezado según estado (neutral/escuchando/analizando/celebrando/alerta) con expo-image (SVG, sin recompilar); en la web, en estados vacíos y errores
- [x] Modo oscuro en la app móvil
- [x] Pulir panel web (dashboard con total grande + franja de indicadores, íconos SVG sin emojis, modal con <dialog> nativo, estados vacíos con acción, carga con bloques, errores con reintentar)
- [x] Accesibilidad: axe-core sin errores en las 7 vistas del panel (claro/oscuro, escritorio/móvil); teclado con foco visible y acciones con nombre; contraste AA en tokens; botones del móvil ≥44 px y crecen con letra grande; Rufo con etiqueta para TalkBack (en la web del móvil expo-image no pone alt: bug de expo-image, no afecta a Android)
- [x] Revisión en navegador (escritorio 1366 px y móvil 390 px, claro/oscuro)
- [ ] Revisión en Android físico (Maicol): onda del micrófono con la voz, caras de Rufo, modo oscuro, TalkBack. Ícono/splash se ven tras la compilación EAS de la fase de autenticación
Íconos móvil: `expo-symbols` (Material Symbols en Android, se cargan por JS). Fuente: `@expo-google-fonts/onest`. Ninguno exige recompilar.
Reglas: solo presentación (sin tocar lógica ni API); evitar paquetes nativos nuevos en móvil
(la recompilación EAS se hace al final de la fase de autenticación); volver a probar el flujo de la demo al terminar.

## Fase de autenticación (después del rediseño)
Cognito User Pool (correo + contraseña + código por correo) en el template SAM; Cognito authorizer en API Gateway;
el backend usa el `sub` del token en lugar de `USER_ID = "001"`. Apps llaman a la API de Cognito con `fetch`
(sin paquetes nativos); sesión en el móvil con `expo-secure-store` (nativo → UNA compilación EAS preview al final
de esta fase, junto con los íconos del rediseño).
- [x] Backend: User Pool + App Client + authorizer (desplegado); `sub` en las 5 Lambdas (las categorías por defecto ya son virtuales, no hay que crearlas)
- [x] Migrar USER#001: no hace falta (Maicol empieza con una cuenta nueva; el script queda por si acaso)
- [x] Móvil: grupo (auth) con login/registro/verificar (Rufo + tokens); chat protegido (`Stack.Protected`); Bearer + renovación; cerrar sesión
- [x] Web: /login, /registro, /verificar; rutas protegidas; token en lib/api.ts; cerrar sesión en la barra lateral
- [x] Pruebas API: 401 sin token (con CORS), renovación de token, dos cuentas aisladas, chat con token
- [x] Pruebas Maicol: misma cuenta en móvil y web; gasto por voz visible en el panel
- [x] Compilación EAS development (SecureStore + íconos) probada en Android; preview lanzada al cerrar la fase
Cliente de Cognito compartido: `packages/auth` (`@voxa/auth`, solo fetch). Sesión: web en localStorage;
móvil en SecureStore si el build lo trae, si no en memoria (hay que iniciar sesión al abrir la app).

## Fase de fixes (después de la autenticación, antes del Día 4)
- [x] Presupuesto por voz sin categoría/monto: `pendingBudget` (backend lo devuelve, la app lo reenvía, Bedrock lo completa)
- [x] Verificar que un gasto por voz se refleje en el dashboard
- [x] "Voxa" siempre con V (`services/voxa-name.ts`; "Bosa" solo al llamar a Voxa, porque es una localidad de Bogotá): pista `contextualStrings: ['Voxa']` en el reconocedor + corregir "Boxa"/"Bosa" en la transcripción (en vivo y final) antes de mostrar y enviar
- [x] Saludo con nombre "Hola, <nombre>, soy Voxa." (móvil; en la web "Hola, <nombre>" en el dashboard y nombre en la barra lateral): pedir nombre en el registro (atributo `name` de Cognito, viene en el idToken); sin nombre → "Hola, soy Voxa."
- [x] Web: dock flotante abajo (píldora naranja que se desliza con anchor positioning) + menú de cuenta en popover arriba a la derecha
- [x] Botón de tema (claro / oscuro / sistema) en app y web (web: en el menú de la cuenta; móvil: botón en el encabezado que rota): web con `[data-theme]` en tokens.css + localStorage sin parpadeo; móvil con `Appearance.setColorScheme()` + SecureStore
- [x] Lambdas nodejs20.x → nodejs24.x (desplegado, las 5 responden)
- [x] Web: modal de Voxa en vez de confirm()/alert() (`ConfirmDialog` en ui.tsx)
- [x] Web: dividir bundle (páginas con React.lazy: inicial 295 kB, Recharts solo en el dashboard) y avisos de lint (0)
- [x] Repo: `.expo/` y `tsconfig.json` de la raíz borrados (restos de correr expo en la raíz); `.expo/` en .gitignore
- [x] Voz: borrar gasto guardado ("cancela ese gasto") y borrar presupuesto → DELETE_EXPENSE / DELETE_BUDGET
- [x] Voz: crear/borrar varios presupuestos y borrar varios gastos (últimos N o por nombre, máx. 10); "botza" → Voxa
- [ ] Errores encontrados al probar en Android y navegador (anotar cómo reproducirlos)
Reglas: un fix a la vez con su prueba; nada de funciones nuevas; repetir la demo al terminar.

## Decisiones técnicas tomadas
- Tabla DynamoDB: `Voxa-Main-dev` (single-table design, PK `USER#<id>`, SK `TRANSACTION#<fecha>#<uuid>`)
- Región AWS: us-east-2 (Ohio)
- Modelo Bedrock: Claude Haiku 4.5 (inference profile `us.anthropic.claude-haiku-4-5-20251001-v1:0`)
- Lambda runtime: Node.js 24.x (esbuild --target=node24)
- Cognito: User Pool `us-east-2_kCHJHLCof`, App Client `5lthk2bkm2308mgmal52cuir4q` (sin secreto, USER_PASSWORD_AUTH + REFRESH_TOKEN_AUTH);
  idToken 1 h, refresh 30 días. Las apps envían `Authorization: Bearer <idToken>`; las Lambdas leen el `sub` con `userIdFrom(event)`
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
- Runtime: migrado de nodejs20.x (obsoleto) a nodejs24.x en la fase de fixes.
- Si `sam deploy` falla con "S3 Access Denied" / "security token invalid": la sesión de `aws login` caducó → `aws login` y reintentar.
- Presupuestos por voz: solo se guardan si la frase trae categoría y monto juntos ("crea un presupuesto de 200.000 para salud").
  Si falta algo, Voxa pregunta, pero aún no recuerda la respuesta (el "pending" solo existe para gastos).
