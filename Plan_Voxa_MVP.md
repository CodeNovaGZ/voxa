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
-   Autenticación con Amazon Cognito.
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
-   Después del rediseño, volver a probar el flujo completo de la demo.

**Entregable:** app móvil y panel web con diseño final, sin regresiones.

### Día 4 --- Lunes 14: pruebas y presentación

**Objetivo:** estabilizar el MVP y preparar una demostración
convincente.

-   [ ] Probar registro de gastos con diferentes frases.
-   [ ] Probar consultas por fecha y categoría.
-   [ ] Verificar cálculos de presupuestos.
-   [ ] Probar edición y eliminación.
-   [ ] Corregir errores prioritarios.
-   [ ] Preparar datos de demostración.
-   [ ] Desplegar aplicación web.
-   [ ] Revisar logs en CloudWatch.
-   [ ] Documentar arquitectura.
-   [ ] Preparar README.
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
