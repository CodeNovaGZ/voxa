// Cliente de la API de Voxa (API Gateway → Lambda → Bedrock/DynamoDB).
// La URL viene de .env: Expo solo expone al código las variables que empiezan con EXPO_PUBLIC_.
import { auth } from '@/services/auth';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Bedrock puede tardar unos segundos; si pasan 30 s, cancelamos.
const TIMEOUT_MS = 30_000;

export type Intent =
  | 'ADD_EXPENSE'
  | 'GET_EXPENSES'
  | 'GET_BUDGET'
  | 'CREATE_BUDGET'
  | 'UPDATE_EXPENSE'
  | 'DELETE_EXPENSE'
  | 'DELETE_BUDGET'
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

// Presupuesto a medias: Voxa preguntó la categoría o el monto que faltaba
export interface PendingBudget {
  action?: 'create' | 'delete';
  amount: number | null;
  category: string | null;
}

/** Envía una frase a Voxa. Si hay gastos o un presupuesto pendientes, van con ella para dar contexto. */
export function sendChatMessage(
  message: string,
  pending?: PendingExpense[] | null,
  pendingBudget?: PendingBudget | null,
): Promise<ChatResponse> {
  return postChat({ message, pending: pending?.length ? pending : null, pendingBudget: pendingBudget ?? null });
}

/** El usuario tocó "Confirmar": guarda los gastos pendientes tal como están. */
export function confirmExpenses(pending: PendingExpense[]): Promise<ChatResponse> {
  return postChat({ confirm: true, pending });
}

async function postChat(payload: Record<string, unknown>): Promise<ChatResponse> {
  if (!API_URL) {
    throw new Error('Falta EXPO_PUBLIC_API_URL en apps/mobile/.env');
  }

  // Token de la sesión (se renueva solo si está por vencer)
  const token = await auth.getIdToken();
  if (!token) throw new Error('Tu sesión terminó. Inicia sesión de nuevo.');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(`${API_URL}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.status === 401) {
      // El token ya no sirve: cerramos la sesión y la app vuelve al inicio de sesión
      await auth.signOut();
      throw new Error('Tu sesión terminó. Inicia sesión de nuevo.');
    }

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
