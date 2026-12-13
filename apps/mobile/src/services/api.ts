// Cliente de la API de Voxa (API Gateway → Lambda → Bedrock/DynamoDB).
// La URL viene de .env: Expo solo expone al código las variables que empiezan con EXPO_PUBLIC_.
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Bedrock puede tardar unos segundos; si pasan 30 s, cancelamos.
const TIMEOUT_MS = 30_000;

export type Intent =
  | 'ADD_EXPENSE'
  | 'GET_EXPENSES'
  | 'GET_BUDGET'
  | 'CREATE_BUDGET'
  | 'UPDATE_EXPENSE'
  | 'UNKNOWN';

// Gasto interpretado por la IA que espera confirmación
export interface PendingExpense {
  amount?: number | null;
  currency?: string | null;
  category?: string | null;
  description?: string | null;
  date?: string | null;
}

// Gasto ya guardado en DynamoDB
export interface Transaction {
  id: string;
  amount: number;
  currency: string;
  categoryId: string;
  description?: string | null;
  date: string;
}

// Lo que responde la Lambda /chat (ver backend/functions/chat/src/handler.ts)
export interface ChatResponse {
  message: string;
  intent: Intent;
  data?: Record<string, unknown> | null;
  needs_confirmation: boolean;
}

/** Envía una frase a Voxa. Si hay gastos pendientes, van con ella para dar contexto. */
export function sendChatMessage(
  message: string,
  pending?: PendingExpense[] | null,
): Promise<ChatResponse> {
  return postChat({ message, pending: pending?.length ? pending : null });
}

/** El usuario tocó "Confirmar": guarda los gastos pendientes tal como están. */
export function confirmExpenses(pending: PendingExpense[]): Promise<ChatResponse> {
  return postChat({ confirm: true, pending });
}

async function postChat(payload: Record<string, unknown>): Promise<ChatResponse> {
  if (!API_URL) {
    throw new Error('Falta EXPO_PUBLIC_API_URL en apps/mobile/.env');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    const body = await res.json();

    if (!res.ok) {
      // La Lambda responde { error: "..." } cuando algo falla
      throw new Error(body?.error ?? `Error del servidor (${res.status})`);
    }

    return body as ChatResponse;
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Voxa tardó demasiado en responder. Intenta de nuevo.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
