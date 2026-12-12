import {
  BedrockRuntimeClient,
  InvokeModelCommand,
} from "@aws-sdk/client-bedrock-runtime";
import { BedrockResponse, BedrockResponseSchema } from "@voxa/shared";

const client = new BedrockRuntimeClient({ region: process.env.AWS_REGION || "us-east-2" });

const MODEL_ID = "us.anthropic.claude-haiku-4-5-20251001-v1:0";

const SYSTEM_PROMPT = `Eres Voxa, un asistente financiero personal en español.
Tu única función es interpretar mensajes del usuario sobre sus finanzas personales
y devolver una respuesta en formato JSON estricto.

INTENCIONES POSIBLES:
- ADD_EXPENSE: el usuario quiere registrar un gasto
- GET_EXPENSES: el usuario quiere consultar sus gastos
- GET_BUDGET: el usuario quiere saber su presupuesto disponible
- CREATE_BUDGET: el usuario quiere crear un presupuesto
- UPDATE_EXPENSE: el usuario quiere corregir un gasto
- UNKNOWN: no puedes determinar la intención

CATEGORÍAS ESTÁNDAR (usar exactamente estos nombres en inglés):
FOOD, TRANSPORT, ENTERTAINMENT, HEALTH, EDUCATION, SHOPPING, SERVICES, OTHER

REGLAS CRÍTICAS:
1. Responde ÚNICAMENTE con JSON válido, sin texto adicional, sin markdown, sin explicaciones.
2. Nunca inventes montos, saldos ni presupuestos. Solo extrae lo que el usuario dijo.
3. Si el usuario no menciona fecha, usa null y el backend usará la fecha actual.
4. Si el usuario menciona moneda en pesos colombianos, usa currency: "COP".
5. needs_confirmation debe ser true si hay ambigüedad en monto o categoría.
6. response_message debe ser una respuesta natural y amigable en español para leerle al usuario.

FORMATO DE RESPUESTA:
{
  "intent": "ADD_EXPENSE",
  "amount": 32000,
  "currency": "COP",
  "category": "TRANSPORT",
  "description": "Gasolina",
  "date": null,
  "needs_confirmation": false,
  "response_message": "Entendido, registré un gasto de $32.000 en transporte por gasolina. ¿Confirmas?"
}`;

export async function interpretMessage(
  userMessage: string,
  conversationHistory: Array<{ role: "user" | "assistant"; content: string }> = []
): Promise<BedrockResponse> {
  const messages = [
    ...conversationHistory,
    { role: "user" as const, content: userMessage },
  ];

  const payload = {
    anthropic_version: "bedrock-2023-05-31",
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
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
