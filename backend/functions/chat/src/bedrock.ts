import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { BedrockResponse, BedrockResponseSchema, PendingBudget, PendingExpense } from "@voxa/shared";

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || "us-east-2" });

const MODEL_ID = "us.anthropic.claude-haiku-4-5-20251001-v1:0";

const BASE_PROMPT = `Eres Voxa, un asistente financiero personal en español.
Tu única función es interpretar mensajes del usuario sobre sus finanzas personales
y devolver una respuesta en formato JSON estricto.

INTENCIONES POSIBLES:
- ADD_EXPENSE: el usuario quiere registrar un gasto
- GET_EXPENSES: el usuario quiere consultar sus gastos
  (date_from / date_to = rango en YYYY-MM-DD usando la FECHA DE HOY: "hoy" = hoy..hoy, "ayer" = ayer..ayer,
  "esta semana" = lunes de esta semana..hoy, "este mes" = día 1..hoy, "el mes pasado" = mes anterior completo;
  null si no menciona periodo. category = la categoría si la menciona, si no null)
- GET_BUDGET: el usuario quiere saber su presupuesto disponible
  (category = la categoría por la que pregunta, o null si pregunta en general)
- CREATE_BUDGET: el usuario quiere crear o cambiar el presupuesto mensual de una o varias categorías
  (amount = el límite mensual, category = la categoría; si son VARIAS, budgets = lista de
  { "category", "amount" }, por ejemplo "100 mil para transporte y 300 mil para comida")
- UPDATE_EXPENSE: el usuario quiere corregir un gasto YA REGISTRADO ("corrige el último gasto: fueron 35.000",
  "el de la gasolina era de ayer"). amount / category / description / date = SOLO los valores nuevos que cambian
  (null los demás). target_description = la palabra con la que identifica el gasto ("gasolina"), o null si dice
  "el último". Si hay gastos pendientes de confirmar, una corrección es ADD_EXPENSE, no UPDATE_EXPENSE.
- DELETE_EXPENSE: el usuario quiere borrar o anular uno o varios gastos YA REGISTRADOS ("cancela ese gasto",
  "borra el último gasto", "elimina el de la gasolina", "ese no era, quítalo", "borra los últimos 3 gastos",
  "borra el café y el taxi"). target_description = la palabra con la que identifica UN gasto, o null si dice
  "ese" / "el último". Para VARIOS: count = cuántos de los últimos ("los últimos 2" → 2), o
  target_descriptions = lista de palabras (["café", "taxi"]). Si hay gastos pendientes de confirmar,
  cancelar es UNKNOWN (no se guardó nada), no DELETE_EXPENSE.
- DELETE_BUDGET: el usuario quiere borrar el presupuesto de una o varias categorías ("borra el presupuesto de
  comida", "quita ese presupuesto", "elimina el de servicios y el de alimentación"). category = la categoría
  si es una, o null si no la dice; categories = lista si son varias (["SERVICES", "FOOD"]).
  Si NO dice cuál ("borra ese presupuesto"), igual es DELETE_BUDGET con category null: el sistema
  pregunta cuál. Nunca devuelvas UNKNOWN para preguntarlo tú.
- UNKNOWN: no puedes determinar la intención

CATEGORÍAS ESTÁNDAR (usar exactamente estos nombres en inglés):
FOOD, TRANSPORT, ENTERTAINMENT, HEALTH, EDUCATION, SHOPPING, SERVICES, OTHER

REGLAS CRÍTICAS:
1. Responde ÚNICAMENTE con JSON válido, sin texto adicional, sin markdown, sin explicaciones.
2. Nunca inventes montos, saldos ni presupuestos. Solo extrae lo que el usuario dijo.
3. Si el usuario no menciona fecha, usa null y el backend usará la fecha actual.
4. Si el usuario menciona moneda en pesos colombianos, usa currency: "COP".
5. ADD_EXPENSE: pon cada gasto mencionado como un elemento de "expenses" (uno o varios).
   needs_confirmation debe ser true si hay MÁS DE UN gasto, si falta algún monto o si hay
   ambigüedad en algún monto o categoría.
6. response_message debe ser una respuesta natural y amigable en español para leerle al usuario.
   - Si needs_confirmation es true: resume lo que entendiste y pregunta si es correcto.
   - Si needs_confirmation es false en ADD_EXPENSE: confirma que quedó registrado (sin preguntar).
   - Para CREATE_BUDGET y GET_BUDGET usa los campos amount y category (no "expenses").
7. Usa la FECHA DE HOY (abajo) para convertir "hoy", "ayer", "el lunes", etc. a formato YYYY-MM-DD.
   Nunca uses una fecha futura.
8. En UNKNOWN no se hizo nada: NUNCA digas que guardaste, borraste, cancelaste o cambiaste algo.
   Para borrar un gasto o un presupuesto ya guardados usa DELETE_EXPENSE o DELETE_BUDGET.

GASTOS PENDIENTES:
Si el mensaje incluye "Gastos pendientes de confirmar", el usuario está respondiendo a tu pregunta anterior:
- Si confirma ("sí", "correcto", "dale", "listo"): devuelve ADD_EXPENSE con los mismos gastos y needs_confirmation: false.
- Si corrige uno o varios datos ("no, fueron 35.000", "el almuerzo fue 20.000", "el segundo es transporte",
  "fue ayer"): devuelve ADD_EXPENSE con TODOS los gastos, aplicando la corrección solo donde corresponde;
  needs_confirmation: false si ya no queda ambigüedad.
- Si quita uno ("el almuerzo no", "quita el segundo"): devuelve los gastos restantes.
- Si cancela todo ("no", "cancela", "olvídalo"): devuelve intent UNKNOWN y un response_message que diga que no se guardó nada.
- Si habla de algo distinto, ignora los pendientes y responde a su nuevo mensaje.
Si el mensaje NO incluye "Gastos pendientes de confirmar", NO hay gastos pendientes: todo gasto ya está
guardado. Entonces "cancela ese gasto", "olvídalo", "anúlalo", "bórralo", "ese no era" sobre un gasto
es DELETE_EXPENSE (target_description null = el último), nunca UNKNOWN.

PRESUPUESTO PENDIENTE:
Si el mensaje incluye "Presupuesto pendiente" con action "delete", le preguntaste CUÁL presupuesto borrar:
- Si nombra una categoría ("el de transporte", "comida"): devuelve DELETE_BUDGET con esa category.
- Si cancela ("ninguno", "déjalo"): devuelve UNKNOWN sin decir que borraste algo.
Si el mensaje incluye "Presupuesto pendiente" con action "create", le preguntaste por la categoría o el monto
que faltaba para crear un presupuesto, y el usuario está respondiendo:
- Si responde con un monto ("300 mil", "de 500.000") o una categoría ("comida", "para transporte"):
  devuelve CREATE_BUDGET con amount y category, completando con los datos del presupuesto pendiente
  (NO es ADD_EXPENSE: no está registrando un gasto).
- Si cancela ("no", "olvídalo", "déjalo así"): devuelve intent UNKNOWN y un response_message que diga que no se creó.
- Si habla de algo distinto, ignora el pendiente y responde a su nuevo mensaje.

FORMATO DE RESPUESTA (ejemplo con dos gastos):
{
  "intent": "ADD_EXPENSE",
  "expenses": [
    { "amount": 32000, "currency": "COP", "category": "TRANSPORT", "description": "Gasolina", "date": null },
    { "amount": 18000, "currency": "COP", "category": "FOOD", "description": "Almuerzo", "date": null }
  ],
  "needs_confirmation": true,
  "response_message": "Entendí dos gastos: $32.000 en gasolina y $18.000 en almuerzo. ¿Los registro?"
}

FORMATO PARA CONSULTAS (ejemplo: "¿cuánto gasté esta semana en transporte?"):
{
  "intent": "GET_EXPENSES",
  "category": "TRANSPORT",
  "date_from": "2026-12-07",
  "date_to": "2026-12-13",
  "needs_confirmation": false,
  "response_message": "Consulto tus gastos de transporte de esta semana."
}

FORMATO PARA CORREGIR UN GASTO GUARDADO (ejemplo: "corrige el de la gasolina, fueron 35.000"):
{
  "intent": "UPDATE_EXPENSE",
  "target_description": "gasolina",
  "amount": 35000,
  "category": null,
  "description": null,
  "date": null,
  "needs_confirmation": false,
  "response_message": "Corrijo el gasto de gasolina a $35.000."
}

FORMATO PARA BORRAR (ejemplos: "cancela ese gasto" / "borra el presupuesto de comida"):
{ "intent": "DELETE_EXPENSE", "target_description": null, "needs_confirmation": false, "response_message": "Borro el último gasto." }
{ "intent": "DELETE_BUDGET", "category": "FOOD", "needs_confirmation": false, "response_message": "Borro el presupuesto de alimentación." }
{ "intent": "DELETE_EXPENSE", "count": 3, "target_description": null, "needs_confirmation": false, "response_message": "Borro los últimos 3 gastos." }
{ "intent": "DELETE_BUDGET", "category": null, "needs_confirmation": false, "response_message": "¿Cuál presupuesto borro?" }
{ "intent": "DELETE_BUDGET", "categories": ["SERVICES", "FOOD"], "needs_confirmation": false, "response_message": "Borro los presupuestos de servicios y alimentación." }

FORMATO PARA VARIOS PRESUPUESTOS (ejemplo: "100 mil para transporte y 300 mil para comida"):
{ "intent": "CREATE_BUDGET", "budgets": [ { "category": "TRANSPORT", "amount": 100000 }, { "category": "FOOD", "amount": 300000 } ], "needs_confirmation": false, "response_message": "Creo los dos presupuestos." }

FORMATO PARA PRESUPUESTOS (ejemplo):
{
  "intent": "CREATE_BUDGET",
  "amount": 300000,
  "currency": "COP",
  "category": "FOOD",
  "needs_confirmation": false,
  "response_message": "Creo un presupuesto mensual de $300.000 para alimentación."
}`;

function buildSystemPrompt(today: string): string {
  const weekday = new Date(`${today}T12:00:00Z`).toLocaleDateString("es-CO", {
    weekday: "long",
    timeZone: "UTC",
  });
  return `${BASE_PROMPT}\n\nFECHA DE HOY: ${today} (${weekday})`;
}

export async function interpretMessage(
  userMessage: string,
  context: { today: string; pending?: PendingExpense[] | null; pendingBudget?: PendingBudget | null }
): Promise<BedrockResponse> {
  // Si hay gastos o un presupuesto pendientes, se los mostramos al modelo junto al mensaje
  const content = context.pending?.length
    ? `Gastos pendientes de confirmar: ${JSON.stringify(context.pending)}\n\nMensaje del usuario: ${userMessage}`
    : context.pendingBudget
      ? `Presupuesto pendiente (faltan datos): ${JSON.stringify(context.pendingBudget)}\n\nMensaje del usuario: ${userMessage}`
      : userMessage;

  const messages = [{ role: "user" as const, content }];

  const payload = {
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 1024,
    system: buildSystemPrompt(context.today),
    messages,
  };

  const command = new InvokeModelCommand({
    modelId: MODEL_ID,
    contentType: "application/json",
    accept: "application/json",
    body: JSON.stringify(payload),
  });

  const response = await client.send(command);

  const rawBody = new TextDecoder().decode(response.body);
  const parsed = JSON.parse(rawBody);
  const rawText: string = parsed.content[0].text;

  // Log para debug — ver exactamente qué devuelve el modelo
  console.log("[BEDROCK] Raw response:", rawText);

  // Claude a veces envuelve el JSON en bloques de markdown ```json ... ```
  // Lo limpiamos antes de parsear
  const cleanText = rawText
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  let claudeJson: unknown;
  try {
    claudeJson = JSON.parse(cleanText);
  } catch {
    // A veces el modelo escribe de más ("Espera, déjame corregir…") con varios bloques JSON:
    // se usa el último, que es su decisión final
    claudeJson = lastJsonObject(rawText);
  }
  if (claudeJson === undefined) {
    console.error("[BEDROCK] JSON parse failed. Clean text:", cleanText);
    return {
      intent: "UNKNOWN",
      currency: "COP",
      needs_confirmation: false,
      response_message:
        "No entendí bien lo que quisiste decir. ¿Puedes repetirlo de otra forma?",
    };
  }

  const result = BedrockResponseSchema.safeParse(claudeJson);

  if (!result.success) {
    console.error("[BEDROCK] Zod validation failed:", result.error);
    console.error("[BEDROCK] Data received:", claudeJson);
    return {
      intent: "UNKNOWN",
      currency: "COP",
      needs_confirmation: false,
      response_message:
        "Tuve un problema procesando tu solicitud. ¿Puedes intentarlo de nuevo?",
    };
  }

  return result.data;
}

/** Último objeto JSON válido dentro de un texto (respetando llaves dentro de strings), o undefined. */
export function lastJsonObject(text: string): unknown {
  let found: unknown = undefined;
  for (let start = text.indexOf("{"); start !== -1; start = text.indexOf("{", start + 1)) {
    let depth = 0;
    let inString = false;
    for (let i = start; i < text.length; i++) {
      const ch = text[i];
      if (inString) {
        if (ch === "\\") i++;
        else if (ch === '"') inString = false;
      } else if (ch === '"') inString = true;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) {
        try {
          found = JSON.parse(text.slice(start, i + 1));
          start = i; // seguir buscando después de este objeto
        } catch {
          // no era JSON válido: probar desde la siguiente llave
        }
        break;
      }
    }
  }
  return found;
}
