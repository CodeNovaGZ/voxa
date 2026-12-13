import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { BedrockResponse, BedrockResponseSchema, PendingExpense } from "@voxa/shared";

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || "us-east-2" });

const MODEL_ID = "us.anthropic.claude-haiku-4-5-20251001-v1:0";

const BASE_PROMPT = `Eres Voxa, un asistente financiero personal en español.
Tu única función es interpretar mensajes del usuario sobre sus finanzas personales
y devolver una respuesta en formato JSON estricto.

INTENCIONES POSIBLES:
- ADD_EXPENSE: el usuario quiere registrar un gasto
- GET_EXPENSES: el usuario quiere consultar sus gastos
- GET_BUDGET: el usuario quiere saber su presupuesto disponible
  (category = la categoría por la que pregunta, o null si pregunta en general)
- CREATE_BUDGET: el usuario quiere crear o cambiar el presupuesto mensual de una categoría
  (amount = el límite mensual, category = la categoría)
- UPDATE_EXPENSE: el usuario quiere corregir un gasto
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

GASTOS PENDIENTES:
Si el mensaje incluye "Gastos pendientes de confirmar", el usuario está respondiendo a tu pregunta anterior:
- Si confirma ("sí", "correcto", "dale", "listo"): devuelve ADD_EXPENSE con los mismos gastos y needs_confirmation: false.
- Si corrige uno o varios datos ("no, fueron 35.000", "el almuerzo fue 20.000", "el segundo es transporte",
  "fue ayer"): devuelve ADD_EXPENSE con TODOS los gastos, aplicando la corrección solo donde corresponde;
  needs_confirmation: false si ya no queda ambigüedad.
- Si quita uno ("el almuerzo no", "quita el segundo"): devuelve los gastos restantes.
- Si cancela todo ("no", "cancela", "olvídalo"): devuelve intent UNKNOWN y un response_message que diga que no se guardó nada.
- Si habla de algo distinto, ignora los pendientes y responde a su nuevo mensaje.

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
  context: { today: string; pending?: PendingExpense[] | null }
): Promise<BedrockResponse> {
  // Si hay gastos pendientes, se los mostramos al modelo junto al mensaje
  const content = context.pending?.length
    ? `Gastos pendientes de confirmar: ${JSON.stringify(context.pending)}\n\nMensaje del usuario: ${userMessage}`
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
