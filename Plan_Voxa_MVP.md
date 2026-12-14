# VOXA --- Plan de desarrollo del MVP

**Concepto:** asistente financiero personal conversacional por voz,
conectado a un panel web de administración e inteligencia financiera.

**Objetivo del hackathon:** construir en cuatro días un MVP funcional
que permita registrar y consultar gastos hablando con un asistente
móvil, y visualizar esos movimientos en una aplicación web con
presupuestos e insights.

------------------------------------------------------------------------

## 1. Visión del producto

### Problema

Registrar gastos manualmente suele ser tedioso. Además, muchas personas
revisan sus movimientos, pero no identifican patrones ni entienden cómo
sus decisiones afectan sus presupuestos.

### Solución

Voxa permite conversar naturalmente para registrar gastos, consultar
información y gestionar presupuestos. Su panel web organiza los
movimientos y utiliza IA para explicar patrones y alertar sobre posibles
desviaciones.

### Experiencia principal

-   **Aplicación móvil:** experiencia conversacional por voz. El usuario
    habla, Voxa interpreta, confirma cuando sea necesario y ejecuta la
    acción.
-   **Aplicación web:** panel administrativo para gestionar movimientos,
    categorías y presupuestos, además de consultar insights.
-   **Backend AWS:** procesa solicitudes, aplica reglas de negocio,
    almacena datos y conecta los servicios de IA.

### Propuesta de valor

> Registra tus gastos hablando. Entiende tu dinero con inteligencia.

------------------------------------------------------------------------

## 2. Alcance del MVP

### Funcionalidades obligatorias (P0)

#### Aplicación móvil

-   Conversación por voz.
-   Transcripción de voz a texto.
-   Registro de gastos mediante lenguaje natural.
-   Confirmación antes de guardar cuando haya ambigüedad.
-   Corrección de información interpretada.
-   Consulta de gastos por día, mes o categoría.
-   Consulta de presupuesto disponible.
-   Respuesta hablada del asistente.

#### Aplicación web

-   Dashboard con resumen financiero.
-   Historial de movimientos.
-   Búsqueda y filtros básicos.
-   Crear, editar y eliminar movimientos.
-   Crear y administrar categorías.
-   Crear presupuestos por categoría.
-   Visualizar porcentaje utilizado y saldo disponible.
-   Sección de insights generados con IA.

#### Backend

-   Persistencia en DynamoDB.
-   Validación de datos con Zod.
-   Procesamiento de lenguaje natural con Amazon Bedrock.
-   Endpoints para movimientos, categorías, presupuestos e insights.
-   Separación de información por usuario.

### Funcionalidades secundarias (P1)

Implementar únicamente si el flujo principal ya funciona:

-   Comparación entre periodos.
-   Alertas por proximidad al límite de presupuesto.
-   Tendencias de gasto.
-   Autenticación con Amazon Cognito (pasa a ser una fase propia: ver "Fase de autenticación" en el plan de trabajo).
-   Resumen financiero hablado.

### Fuera del alcance del hackathon

-   Conexión con bancos.
-   Pagos o transferencias.
-   Lectura automática de extractos bancarios.
-   Gestión completa de ingresos, deudas e inversiones.
-   Predicciones financieras avanzadas.
-   Sincronización compleja en tiempo real.

**Regla de alcance:** es preferible entregar un flujo completo y estable
que muchas funciones incompletas.

------------------------------------------------------------------------

## 3. Experiencia de usuario

### 3.1 Aplicación móvil: asistente conversacional

El usuario abre Voxa y puede hablar de forma natural.

Ejemplos:

-   "Acabo de gastar 32.000 pesos en gasolina".
-   "Ayer gasté 18.000 en almuerzo".
-   "¿Cuánto he gastado esta semana?".
-   "¿Cuánto presupuesto me queda para transporte?".
-   "Crea un presupuesto mensual de 300.000 pesos para alimentación".
-   "Corrige el último gasto: fueron 35.000, no 32.000".

Flujo de registro:

1.  El usuario habla.
2.  El dispositivo convierte la voz en texto.
3.  El backend envía el texto y el contexto necesario a Bedrock.
4.  Bedrock devuelve una intención y los datos estructurados.
5.  El backend valida la información y calcula los valores.
6.  Si falta información, Voxa pregunta.
7.  El usuario confirma.
8.  El backend guarda el movimiento en DynamoDB.
9.  La aplicación muestra y comunica la confirmación.

**Regla crítica:** Bedrock interpreta; el backend valida, calcula y
guarda. El modelo nunca debe inventar precios, saldos ni presupuestos.

Para acelerar el MVP, usar el reconocimiento de voz y la síntesis de voz
disponibles en el dispositivo. Amazon Transcribe puede integrarse si el
tiempo y la configuración lo permiten.

### 3.2 Aplicación web: panel administrativo e insights

Secciones:

  Sección        Responsabilidad
  -------------- --------------------------------------------
  Dashboard      Resumen, gráficos, indicadores e insights
  Movimientos    Historial, filtros, búsqueda y edición
  Presupuestos   Límites por categoría y progreso
  Categorías     Crear, editar y organizar categorías
  Insights       Hallazgos y explicaciones generadas por IA

Indicadores del dashboard:

-   Total gastado en el periodo.
-   Presupuesto total.
-   Dinero disponible.
-   Distribución por categoría.
-   Evolución de gastos.
-   Categorías que se acercan al límite.
-   Insights relevantes.

Ejemplos de insights:

-   "Transporte representa una proporción mayor de tus gastos que el
    periodo anterior".
-   "Si mantienes este ritmo, podrías superar el presupuesto de
    alimentación".
-   "Tus gastos de entretenimiento se concentran principalmente los
    fines de semana".

Los insights deben calcularse a partir de movimientos reales. La IA
puede explicar los resultados, pero los cálculos deben provenir del
backend.

------------------------------------------------------------------------

## 4. Arquitectura tecnológica

### Stack

  -----------------------------------------------------------------------
  Capa                                Tecnología
  ----------------------------------- -----------------------------------
  Aplicación móvil                    React Native + Expo + TypeScript

  Aplicación web                      React + TypeScript + Tailwind CSS

  Backend                             Node.js + TypeScript

  API                                 Amazon API Gateway

  Cómputo                             AWS Lambda

  IA generativa                       Amazon Bedrock

  Voz                                 APIs de voz del dispositivo; Amazon
                                      Transcribe como alternativa

  Base de datos                       Amazon DynamoDB

  Autenticación                       Amazon Cognito, si alcanza el
                                      tiempo

  Validaciones                        Zod

  Infraestructura                     AWS SAM

  Hosting web                         AWS Amplify

  Monitoreo                           Amazon CloudWatch
  -----------------------------------------------------------------------

### Flujo general

``` text
Aplicación móvil (Expo)
        |
        | Voz -> texto
        v
Amazon API Gateway
        |
        v
AWS Lambda
        |
        +------> Amazon Bedrock
        |          Interpreta intención y extrae datos
        |
        +------> Validaciones y reglas de negocio
        |
        v
Amazon DynamoDB
        ^
        |
AWS Lambda + API Gateway
        ^
        |
Aplicación web (React)
```

### Responsabilidad de los servicios

  Servicio      Uso
  ------------- ----------------------------------------------------------
  API Gateway   Exponer los endpoints del backend
  Lambda        Ejecutar lógica de negocio
  Bedrock       Interpretar lenguaje natural y redactar insights
  DynamoDB      Guardar usuarios, movimientos, categorías y presupuestos
  Cognito       Gestionar autenticación
  CloudWatch    Consultar logs y detectar errores
  Amplify       Desplegar la aplicación web
  Transcribe    Alternativa para transcribir audio desde AWS

No es necesario integrar todos los servicios por el simple hecho de
utilizarlos. Cada servicio debe tener una responsabilidad demostrable.

------------------------------------------------------------------------

## 5. Diseño del backend

### Endpoints propuestos

  Método   Endpoint               Función
  -------- ---------------------- -----------------------------------------
  POST     `/chat`                Procesar una interacción conversacional
  GET      `/transactions`        Consultar movimientos
  POST     `/transactions`        Crear movimiento
  PATCH    `/transactions/{id}`   Editar movimiento
  DELETE   `/transactions/{id}`   Eliminar movimiento
  GET      `/categories`          Consultar categorías
  POST     `/categories`          Crear categoría
  PATCH    `/categories/{id}`     Editar categoría
  GET      `/budgets`             Consultar presupuestos
  POST     `/budgets`             Crear presupuesto
  PATCH    `/budgets/{id}`        Editar presupuesto
  GET      `/insights`            Consultar insights

Para ahorrar tiempo, el endpoint `/chat` puede manejar inicialmente las
intenciones de registrar y consultar gastos. Las operaciones
administrativas del dashboard pueden utilizar endpoints específicos.

### Intenciones conversacionales iniciales

-   `ADD_EXPENSE`
-   `GET_EXPENSES`
-   `GET_BUDGET`
-   `CREATE_BUDGET`
-   `UPDATE_EXPENSE`
-   `UNKNOWN`

Ejemplo de salida estructurada de Bedrock:

``` json
{
  "intent": "ADD_EXPENSE",
  "amount": 32000,
  "currency": "COP",
  "category": "TRANSPORT",
  "description": "Gasolina",
  "date": "2026-12-11",
  "needs_confirmation": true
}
```

El backend debe comprobar:

-   Que el valor sea válido y positivo.
-   Que la categoría exista o pueda asociarse a una categoría válida.
-   Que la fecha sea válida.
-   Que el usuario esté autorizado para operar sobre ese registro.
-   Que no se guarde una transacción duplicada por reintentos.

------------------------------------------------------------------------

## 6. Modelo de datos inicial

Tabla propuesta: `Voxa-Main`.

Cada registro debe estar asociado a un usuario. La clave de partición
puede utilizar `USER#<userId>` y la clave de ordenamiento puede
identificar el tipo y el registro.

  Entidad       Datos principales
  ------------- -------------------------------------------------
  USER          Identificador, nombre y preferencias
  TRANSACTION   ID, valor, tipo, categoría, descripción y fecha
  CATEGORY      ID, nombre, color y usuario
  BUDGET        ID, categoría, límite, periodo y usuario
  INSIGHT       ID, hallazgo, explicación, periodo y fecha

Ejemplo de movimiento:

``` json
{
  "PK": "USER#001",
  "SK": "TRANSACTION#2026-12-11#TX001",
  "type": "EXPENSE",
  "amount": 32000,
  "currency": "COP",
  "categoryId": "TRANSPORT",
  "description": "Gasolina",
  "date": "2026-12-11"
}
```

El diseño definitivo de índices debe responder a las consultas
necesarias: movimientos por fecha, movimientos por categoría y
presupuestos del usuario.

------------------------------------------------------------------------

## 7. Estructura del repositorio

Monorepo para compartir tipos y esquemas entre aplicaciones.

``` text
voxa/
├── apps/
│   ├── mobile/              # React Native + Expo
│   └── web/                 # React + TypeScript
│
├── backend/
│   ├── functions/
│   │   ├── chat/
│   │   ├── transactions/
│   │   ├── categories/
│   │   ├── budgets/
│   │   └── insights/
│   │
│   └── infrastructure/      # AWS SAM
│
├── packages/
│   └── shared/              # Tipos y esquemas Zod
│
├── docs/
│   ├── architecture.md
│   └── demo.md
│
└── README.md
```

No es obligatorio crear una Lambda independiente para cada endpoint
desde el primer día. Se puede comenzar con menos funciones y separar
responsabilidades cuando sea necesario.

------------------------------------------------------------------------

## 8. Plan de trabajo de cuatro días

### Día 1 --- Viernes 11: cerebro y backend

**Objetivo:** registrar y consultar gastos desde el backend.

-   [ ] Crear repositorio nuevo en GitHub.
-   [ ] Crear estructura del monorepo.
-   [ ] Configurar cuenta AWS y región.
-   [ ] Verificar acceso a Amazon Bedrock y disponibilidad del modelo
    elegido.
-   [ ] Crear tabla DynamoDB.
-   [ ] Crear API Gateway y Lambda.
-   [ ] Conectar Lambda con Bedrock.
-   [ ] Diseñar prompt para extraer intenciones y datos.
-   [ ] Validar respuestas con Zod.
-   [ ] Probar registro y consulta desde Postman o una herramienta
    equivalente.

**Entregable:** backend capaz de interpretar una frase y guardar un
gasto real en DynamoDB.

### Día 2 --- Sábado 12: aplicación móvil conversacional

**Objetivo:** registrar y consultar gastos hablando con Voxa.

-   [ ] Crear aplicación Expo.
-   [ ] Diseñar pantalla de conversación.
-   [ ] Implementar reconocimiento de voz.
-   [ ] Mostrar transcripción.
-   [ ] Conectar aplicación con `/chat`.
-   [ ] Mostrar datos interpretados por la IA.
-   [ ] Implementar confirmación y corrección.
-   [ ] Reproducir respuestas mediante voz.
-   [ ] Probar registro y consulta de gastos.

**Entregable:** asistente móvil que conversa y trabaja con datos
persistidos.

### Día 3 --- Domingo 13: panel administrativo e insights

**Objetivo:** visualizar y administrar desde la web los datos
registrados desde el móvil.

-   [ ] Crear aplicación React.
-   [ ] Diseñar dashboard.
-   [ ] Mostrar indicadores financieros.
-   [ ] Implementar historial y filtros.
-   [ ] Implementar categorías.
-   [ ] Implementar presupuestos.
-   [ ] Conectar gráficas con datos reales.
-   [ ] Crear cálculo de progreso de presupuestos.
-   [ ] Implementar al menos dos insights.
-   [ ] Verificar que un gasto nuevo se refleje en el dashboard.

**Entregable:** panel web conectado al backend y a los mismos datos de
la aplicación móvil.

### Fase de rediseño --- cierre del desarrollo (app móvil y web)

**Cuándo:** al terminar las funcionalidades (Día 3 y pendientes P1), antes de las
pruebas finales del Día 4, para que la estabilización cubra el nuevo diseño.

**Objetivo:** que Voxa se vea como un producto coherente y pulido en el móvil y en la
web, sin cambiar lo que ya funciona.

-   [ ] Definir identidad visual: paleta, tipografía, logo/ícono y tono de los mensajes.
-   [ ] Unificar tokens de diseño (colores, espaciados, radios) entre móvil y web.
-   [ ] Rediseñar la pantalla de conversación (burbujas, tarjeta de gasto, botón de micrófono y estados: escuchando, procesando, hablando).
-   [ ] Ícono, splash y nombre de la app móvil.
-   [ ] Modo oscuro en la app móvil (la web ya lo tiene).
-   [ ] Pulir el panel web: dashboard, tablas, formularios, estados vacíos y de error.
-   [ ] Revisar accesibilidad: contraste, tamaños táctiles, lectores de pantalla.
-   [ ] Revisar en Android físico y en escritorio y móvil del navegador.

**Reglas de la fase:**

-   No cambiar la lógica ni la API: solo presentación.
-   En la app móvil, evitar paquetes nativos nuevos (obligarían a recompilar el APK con EAS);
    si se necesitan (por ejemplo, fuentes nuevas), hacer una sola compilación al final de la fase.
    **Actualización:** esa compilación se mueve al final de la fase de autenticación, que agrega
    `expo-secure-store` (nativo); así se compila una sola vez con todo.
-   Después del rediseño, volver a probar el flujo completo de la demo.

**Entregable:** app móvil y panel web con diseño final, sin regresiones.

### Fase de autenticación --- login y registro (backend, móvil y web)

**Cuándo:** después del rediseño y antes de la fase de fixes. Las pantallas nuevas
usan los tokens de diseño y a Rufo, así que el rediseño debe estar cerrado.

**Objetivo:** que cada persona tenga su cuenta y vea solo sus datos, en el móvil y en
la web, con la misma cuenta. Hoy todo se guarda con un usuario fijo (`USER_ID = "001"`).

**Decisiones:**

-   **Amazon Cognito User Pool** con correo y contraseña, y verificación por código
    enviado al correo. Se crea en el template de SAM, igual que el resto de la infraestructura.
-   **API Gateway valida el token** con un *Cognito authorizer* en todas las rutas.
    La Lambda ya no recibe peticiones sin sesión.
-   **El usuario sale del token**: el backend usa el `sub` de Cognito como `userId` en
    lugar de `"001"`. El cliente nunca envía su propio `userId`.
-   **Cliente de autenticación sin paquetes nativos**: las apps llaman a la API pública de
    Cognito con `fetch` (registro, confirmación, inicio de sesión y renovación del token).
    Así no hace falta recompilar por la librería de autenticación.
-   **Guardar la sesión en el móvil con `expo-secure-store`**. Es nativo: se agrega en la
    misma compilación EAS del rediseño, para hacer **una sola compilación** al final de esta fase.

**Backend:**

-   [ ] Agregar al template de SAM el User Pool, el App Client (sin secreto, con
    `USER_PASSWORD_AUTH` y `REFRESH_TOKEN_AUTH`) y el *authorizer* en API Gateway.
-   [ ] Reemplazar `USER_ID` por una función que lea el `sub` del token, en las 5 Lambdas
    (chat, transactions, categories, budgets, insights).
-   [ ] Crear las categorías predeterminadas la primera vez que un usuario nuevo entra.
-   [ ] Migrar los datos de `USER#001` a la cuenta de demostración (script que copia los registros).
-   [ ] Desplegar y probar con Postman: sin token responde 401, con token solo trae lo del dueño.

**App móvil:**

-   [ ] Pantallas de inicio de sesión, registro y verificación del código (grupo `(auth)` en
    Expo Router), con Rufo y los tokens de diseño.
-   [ ] Proteger el chat: sin sesión, la app abre el inicio de sesión.
-   [ ] Enviar `Authorization: Bearer <token>` en cada llamada y renovar el token cuando venza.
-   [ ] Cerrar sesión (desde el encabezado del chat).
-   [ ] Mensajes de error claros: correo ya registrado, contraseña débil, código incorrecto, sin conexión.

**Panel web:**

-   [ ] Páginas `/login`, `/registro` y `/verificar`, con el mismo diseño del panel.
-   [ ] Proteger todas las rutas del panel y redirigir al inicio de sesión sin sesión.
-   [ ] Enviar el token en `lib/api.ts` y renovarlo cuando venza.
-   [ ] Cerrar sesión desde la barra lateral, mostrando el correo de la cuenta.

**Pruebas:**

-   [ ] Registrar una cuenta nueva en el móvil y entrar con ella en la web.
-   [ ] Dos cuentas distintas no ven los datos de la otra (gastos, categorías, presupuestos, insights).
-   [ ] Un gasto dicho por voz aparece en el panel de la misma cuenta.
-   [ ] Compilación EAS `preview` con `expo-secure-store` e íconos nuevos, probada en Android físico.

**Reglas de la fase:**

-   No guardar contraseñas ni tokens en el código ni en el repositorio. Única excepción, decidida a
    propósito: la cuenta de demostración `demo@voxa.app` (solo datos de prueba) está en el README para el jurado.
-   No cambiar la lógica del chat: solo cambia de dónde sale el usuario.
-   La cuenta de demostración debe tener los datos de la demo antes del Día 4.

**Entregable:** registro e inicio de sesión funcionando en el móvil y la web, con los
datos separados por usuario.

### Fase de fixes --- estabilización antes de la demo

**Cuándo:** después de la autenticación y antes de las pruebas finales del Día 4.

**Objetivo:** cerrar los errores conocidos y los que aparezcan al probar el rediseño y
la autenticación, sin agregar funciones nuevas.

**Errores conocidos:**

-   [x] Presupuestos por voz: si falta la categoría o el monto, Voxa pregunta pero no recuerda
    la respuesta (el `pending` solo existe para gastos). Agregar el pendiente de presupuesto.
-   [x] Verificar que un gasto registrado por voz se refleje en el dashboard (pendiente del Día 3).
-   [x] Escribir siempre "Voxa" con V: el reconocimiento de voz en español no distingue V de B y
    puede transcribir "Boxa" o "Bosa". Darle "Voxa" como pista al reconocedor (`contextualStrings`
    en `expo-speech-recognition`) y corregir la transcripción antes de mostrarla y enviarla
    (también en la transcripción en vivo). Detalle pequeño, pero se nota en la demo.
-   [x] Saludo con nombre: "Hola, Maicol, soy Voxa." en el inicio del chat (y en el panel web).
    Hoy el registro solo pide correo, así que hay que pedir el nombre al crear la cuenta
    (atributo estándar `name` de Cognito, que llega dentro del idToken) y guardarlo en la sesión.
    Si una cuenta no tiene nombre (las creadas antes), usar "Hola, soy Voxa." como ahora.
-   [x] Web: menú de navegación más original, menos clásico. Hoy es la barra lateral típica
    de panel (logo arriba, lista de enlaces con ícono, cuenta abajo). Proponer una navegación
    con la identidad de Rufo (por ejemplo, un riel compacto o una barra flotante) que funcione
    con teclado, en celular y en modo oscuro, sin perder claridad sobre en qué página estás.
-   [x] Botón para cambiar el tema (claro, oscuro o el del sistema) en la app y en la web.
    Hoy el tema sigue solo al sistema. Web: `tokens.css` usa `prefers-color-scheme`, así que
    `build-css.mjs` debe generar también `[data-theme="dark"]`/`[data-theme="light"]` y guardar
    la elección en `localStorage` (aplicarla antes de pintar para que no parpadee). Móvil:
    `Appearance.setColorScheme()` y guardar la elección (SecureStore, tras la compilación EAS).
    Por defecto, "Sistema".
-   [x] Migrar el runtime de las Lambdas de `nodejs20.x` (obsoleto) a `nodejs24.x`.
-   [x] Web: reemplazar `confirm()` y `alert()` del navegador por el modal de Voxa al eliminar.
-   [x] Web: dividir el bundle (más de 500 kB): cargar las gráficas solo en las páginas que las usan.
-   [x] Web: resolver los avisos de lint (`set-state-in-effect` en `useApi`,
    `only-export-components` en `TableToggle` y `SpendingChart`).
-   [x] Repositorio: decidir qué hacer con `.expo/` y el `tsconfig.json` de la raíz (sin seguimiento).

**Errores encontrados en pruebas:**

-   [x] Voz: "cancela ese gasto" después de guardarlo respondía "lo cancelé" pero el gasto seguía
    guardado, y "borra el presupuesto de alimentación" no hacía nada. Se agregaron las intenciones
    `DELETE_EXPENSE` y `DELETE_BUDGET` (el backend borra y LUEGO lo dice), el pendiente de "¿cuál
    presupuesto borro?" y un filtro: si no había nada pendiente, Voxa no puede afirmar que canceló o guardó algo.
-   [x] Voz: varios a la vez. Crear varios presupuestos en una frase (guarda los completos y pregunta por
    el que falta), borrar varios presupuestos ("el de servicios y el de alimentación") y varios gastos
    ("los últimos 3", "el café y el taxi"; máximo 10 por frase). Los gastos ya aceptaban varios.
-   [x] "Voxa" llegó como "botza": la corrección ahora cubre B/V + o + sonido de x (x, ks, cs, z, tz, ts) + a.
-   [x] Revisión de accesibilidad del APK en emulador (árbol de accesibilidad = lo que lee TalkBack): todo
    botón y campo tiene nombre. Arreglado: Atrás desde "Crea tu cuenta" cerraba la app; botones del
    encabezado de 44 a 48 dp; si el micrófono queda bloqueado, el siguiente toque abre Ajustes.
-   [x] Verificación completa antes del preview: "borra ese presupuesto" (sin decir cuál) caía en UNKNOWN y
    Voxa preguntaba sin recordar la pregunta. Ahora es DELETE_BUDGET con category null y el backend pregunta.

-   [ ] Anotar aquí cada error que salga al probar en el Android físico y el navegador:
    cómo reproducirlo, qué se esperaba y qué pasó.

**Reglas de la fase:**

-   Un fix a la vez, con su prueba: reproducir el error, corregirlo y volver a probarlo.
-   Priorizar lo que se ve en el guion de la demo.
-   Nada de funciones nuevas: si algo no es un error, va a la lista de después del hackathon.
-   Al terminar, repetir el flujo completo de la demo en el teléfono y en la web.

**Entregable:** lista de errores conocidos cerrada y flujo de la demo estable.

### Día 4 --- Lunes 14: pruebas y presentación

**Objetivo:** estabilizar el MVP y preparar una demostración
convincente.

-   [ ] Probar registro de gastos con diferentes frases.
-   [ ] Probar consultas por fecha y categoría.
-   [ ] Verificar cálculos de presupuestos.
-   [ ] Probar edición y eliminación.
-   [ ] Corregir errores prioritarios.
-   [x] Preparar datos de demostración: `backend/scripts/seed-demo.mjs` (cuenta demo@voxa.app).
-   [x] Desplegar aplicación web: Amplify Hosting (en la plantilla de SAM), `npm run deploy:web`.
    https://main.d6r9e80nzw7k4.amplifyapp.com
-   [x] App de voz también en el navegador (Expo web en Amplify): el jurado prueba todo sin instalar nada.
    https://main.d1f2tzhn9r829v.amplifyapp.com — sesión y tema en localStorage, confirmación del
    navegador al cerrar sesión, aviso si el navegador no reconoce voz.
-   [x] Revisar logs en CloudWatch: 0 errores salvo uno de Bedrock con dos bloques JSON (ahora se toma el
    último). /chat: mediana 0,8 s, p95 1,9 s.
-   [ ] Documentar arquitectura.
-   [x] Preparar README (enfocado en el Reto 3).
-   [ ] Ensayar presentación.

**Entregable:** MVP desplegado, probado y listo para presentar.

------------------------------------------------------------------------

## 9. Guion de demostración

Duración sugerida: 3 a 5 minutos.

### Escena 1 --- Registrar gastos por voz

Desde el móvil:

> "Voxa, gasté 32.000 pesos en gasolina y 18.000 en almuerzo".

Voxa interpreta las dos transacciones, muestra los datos y solicita
confirmación.

### Escena 2 --- Confirmar y guardar

El usuario confirma. El backend valida y guarda los dos movimientos en
DynamoDB.

### Escena 3 --- Mostrar el panel web

Se abre el dashboard y se observa que los movimientos aparecen en el
historial. Los indicadores y gráficos reflejan los nuevos valores.

### Escena 4 --- Consultar información

Desde el móvil:

> "¿Cuánto he gastado este mes en transporte?".

Voxa consulta los datos y responde con el valor real.

### Escena 5 --- Mostrar un insight

El dashboard presenta un hallazgo basado en los movimientos y
presupuestos del usuario. Por ejemplo, una categoría que está cerca de
superar su límite.

**Resultado que debe percibir el jurado:** una conversación se convierte
en datos estructurados, los datos se convierten en información y la IA
ayuda a entenderlos.

------------------------------------------------------------------------

## 10. Criterios de éxito

  -----------------------------------------------------------------------
  Criterio                            Resultado esperado
  ----------------------------------- -----------------------------------
  Voz                                 El usuario puede registrar un gasto
                                      hablando

  IA                                  Bedrock identifica intención, valor
                                      y categoría

  Validación                          El backend evita guardar datos
                                      incorrectos

  Persistencia                        Los datos quedan almacenados en
                                      DynamoDB

  Integración                         Móvil y web consultan los mismos
                                      datos

  Administración                      El usuario puede gestionar
                                      categorías y presupuestos

  Insights                            El sistema explica patrones basados
                                      en datos reales

  AWS                                 Los servicios integrados tienen una
                                      función clara

  Demo                                El flujo completo funciona sin
                                      intervención manual en la base de
                                      datos
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 11. Riesgos y decisiones técnicas

### Riesgo: acceso o configuración de Bedrock

Verificar el acceso al modelo y la región desde el primer día. No dejar
esta validación para el final. Si el modelo elegido no está disponible,
escoger otro modelo habilitado.

### Riesgo: complejidad de voz

La prioridad es una experiencia conversacional funcional. Usar primero
las APIs de voz del dispositivo. Integrar Transcribe solo si aporta
valor y no compromete el calendario.

### Riesgo: tiempo de desarrollo

Construir primero el flujo completo:

1.  Hablar.
2.  Interpretar.
3.  Confirmar.
4.  Guardar.
5.  Consultar.
6.  Visualizar.

Después agregar funciones administrativas y detalles visuales.

### Riesgo: insights inventados

Los cálculos deben hacerse en el backend. Bedrock recibe resultados
calculados y los explica. No debe inventar tendencias ni afirmar
comparaciones para las que no haya datos suficientes.

### Riesgo: seguridad

-   No incluir credenciales AWS en el frontend.
-   Usar roles IAM con permisos mínimos.
-   Validar la identidad del usuario en el backend.
-   Aislar los registros por usuario.
-   No confiar en un `userId` enviado libremente por el cliente.

------------------------------------------------------------------------

## 12. Decisiones iniciales del proyecto

-   **Cuenta AWS:** cuenta activa existente.
-   **Aplicación móvil:** React Native + Expo.
-   **Aplicación web:** React + TypeScript.
-   **IA:** Amazon Bedrock.
-   **Base de datos:** Amazon DynamoDB.
-   **Repositorio:** nuevo repositorio.
-   **Arquitectura:** serverless.
-   **Prioridad:** experiencia conversacional y dashboard conectado.

## 13. Principio de desarrollo

Voxa no debe ser una colección de pantallas ni una demostración
artificial de servicios AWS.

Debe ser un producto coherente:

-   La voz reduce la fricción de registrar gastos.
-   La IA comprende la intención del usuario.
-   El backend garantiza la integridad de la información.
-   AWS permite procesar y almacenar los datos.
-   El panel web convierte los movimientos en conocimiento útil.

**La meta no es construir el producto financiero definitivo en cuatro
días. Es demostrar una experiencia completa, útil y técnicamente
defendible.**
