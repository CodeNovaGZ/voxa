import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import {
  ChatMessageSchema,
  CreateTransaction,
  CreateTransactionSchema,
  PendingExpense,
  Transaction,
} from "@voxa/shared";
import { interpretMessage } from "./bedrock";
import { createTransaction } from "../../../lib/src/db";
import { userIdFrom } from "../../../lib/src/auth";
import { HttpError } from "../../../lib/src/http";
import { todayString } from "../../../lib/src/dates";
import { deleteExpenseFromChat, queryExpenses, updateExpenseFromChat } from "./expenses";
import { createBudgetFromChat, deleteBudgetFromChat, getBudgetFromChat } from "./budgets";

// ─── Helper: respuesta HTTP estandarizada ─────────────────────────────────────

function response(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      // CORS: permite que la app web y móvil llamen a este endpoint
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

// ─── Helper: formato de pesos ─────────────────────────────────────────────────

function formatCOP(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(value);
}

// ─── Helpers: validar y guardar gastos ────────────────────────────────────────
// Bedrock interpreta; aquí el backend valida con Zod y guarda.
// Con varios gastos, se validan TODOS antes de guardar alguno: o se guardan
// todos o ninguno (así no queda un gasto a medias si otro tiene un error).

function validateExpenses(expenses: PendingExpense[]) {
  const valid: CreateTransaction[] = [];
  for (const [i, expense] of expenses.entries()) {
    const label = expenses.length > 1 ? `El gasto ${i + 1}${expense.description ? ` (${expense.description})` : ""}: ` : "";
    const parsed = CreateTransactionSchema.safeParse({
      amount: expense.amount,
      currency: expense.currency || "COP",
      type: "EXPENSE",
      categoryId: expense.category || "OTHER",
      description: expense.description,
      date: expense.date || todayString(),
    });
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const text = issue.path[0] === "amount" ? "falta el monto o no es válido." : issue.message;
      return { ok: false as const, error: label + text };
    }
    if (parsed.data.date > todayString()) {
      return { ok: false as const, error: label + "la fecha no puede ser futura." };
    }
    valid.push(parsed.data);
  }
  return { ok: true as const, valid };
}

async function saveExpenses(userId: string, expenses: CreateTransaction[]) {
  const saved = [];
  for (const expense of expenses) saved.push(await createTransaction(userId, expense));
  return saved;
}

function savedMessage(saved: Transaction[]): string {
  const total = saved.reduce((s, t) => s + t.amount, 0);
  return saved.length === 1
    ? `Listo, registré ${formatCOP(total)}.`
    : `Listo, registré ${saved.length} gastos por ${formatCOP(total)} en total.`;
}

// Frases en pasado que afirman una acción ("cancelé", "no se guardó nada", "fueron borrados").
// Preguntas como "¿quieres registrar un gasto?" no cuentan.
const CLAIMS_ACTION =
  /\b(cancel[eé]|borr[eé]|elimin[eé]|anul[eé]|guard[eé]|registr[eé]|no se (guard|registr)[oó]|(fue|fueron|quedó|quedaron) (cancelad|borrad|eliminad|anulad|guardad|registrad))/i;

// ─── Handler principal ────────────────────────────────────────────────────────
// Lambda llama a esta función por cada petición que llega desde API Gateway.

export const handler = async (
  event: APIGatewayProxyEvent
): Promise<APIGatewayProxyResult> => {
  // Manejo de preflight CORS (el navegador pregunta antes de hacer la petición real)
  if (event.httpMethod === "OPTIONS") {
    return response(200, {});
  }

  try {
    // 0. Usuario autenticado: sale del token de Cognito, nunca del body
    const userId = userIdFrom(event);

    // 1. Parsear y validar el body de la petición
    if (!event.body) {
      return response(400, { error: "El body es requerido" });
    }

    const rawBody = JSON.parse(event.body);
    const validation = ChatMessageSchema.safeParse(rawBody);

    if (!validation.success) {
      return response(400, {
        error: "Datos inválidos",
        details: validation.error.flatten(),
      });
    }

    const { message, pending, pendingBudget, confirm } = validation.data;

    console.log(`[CHAT] userId=${userId} message="${message}" pending=${JSON.stringify(pending ?? null)} pendingBudget=${JSON.stringify(pendingBudget ?? null)} confirm=${!!confirm}`);

    // 2a. El usuario tocó "Confirmar": guardamos los gastos pendientes sin pasar por Bedrock
    if (confirm && pending) {
      const check = validateExpenses(pending);
      if (!check.ok) {
        return response(200, {
          message: `No pude guardarlo. ${check.error}`,
          intent: "ADD_EXPENSE",
          data: { expenses: pending },
          needs_confirmation: true,
        });
      }
      const saved = await saveExpenses(userId, check.valid);
      return response(200, {
        message: savedMessage(saved),
        intent: "ADD_EXPENSE",
        data: { transactions: saved },
        needs_confirmation: false,
      });
    }

    // 2b. Enviar el mensaje (y el gasto pendiente, si hay) a Bedrock para interpretarlo
    const interpreted = await interpretMessage(message, { today: todayString(), pending, pendingBudget });

    console.log(`[CHAT] intent=${interpreted.intent}`, interpreted);

    // 3. Actuar según la intención detectada
    switch (interpreted.intent) {
      case "ADD_EXPENSE": {
        // Gastos interpretados (uno o varios), con la fecha ya resuelta para mostrarlos en la app.
        // Si el modelo usó el formato antiguo (campos sueltos), lo convertimos en una lista.
        const items = interpreted.expenses?.length
          ? interpreted.expenses
          : [{ amount: interpreted.amount, currency: interpreted.currency, category: interpreted.category, description: interpreted.description, date: interpreted.date }];
        const expenses: PendingExpense[] = items.map((e) => ({
          amount: e.amount ?? null,
          currency: e.currency || "COP",
          category: e.category ?? null,
          description: e.description ?? null,
          date: e.date || todayString(),
        }));

        // ¿Hay que preguntar antes de guardar?
        // - el modelo lo pide (ambigüedad), o falta algún monto, o
        // - son varios gastos y es la PRIMERA vez que se interpretan (si el usuario ya está
        //   respondiendo a la confirmación, `pending` existe y no volvemos a preguntar).
        const firstTimeMultiple = expenses.length > 1 && !pending?.length;
        const mustAsk = interpreted.needs_confirmation || firstTimeMultiple || expenses.some((e) => !e.amount);

        if (mustAsk) {
          // Si el backend decide preguntar y el modelo no, el mensaje del modelo podría decir
          // "registrado": lo reemplazamos por un resumen escrito por el backend.
          const summary = expenses
            .map((e) => `${e.amount ? formatCOP(e.amount) : "sin monto"}${e.description ? ` en ${e.description.toLowerCase()}` : ""}`)
            .join(" y ");
          const message = interpreted.needs_confirmation
            ? interpreted.response_message
            : `Entendí ${expenses.length === 1 ? "un gasto" : `${expenses.length} gastos`}: ${summary}. ¿Los registro?`;
          return response(200, {
            message,
            intent: interpreted.intent,
            data: { expenses },
            needs_confirmation: true,
          });
        }

        const check = validateExpenses(expenses);
        if (!check.ok) {
          return response(200, {
            message: `Necesito más información. ${check.error}`,
            intent: interpreted.intent,
            data: { expenses },
            needs_confirmation: true,
          });
        }

        const saved = await saveExpenses(userId, check.valid);
        return response(200, {
          message: interpreted.response_message,
          intent: interpreted.intent,
          data: { transactions: saved },
          needs_confirmation: false,
        });
      }

      case "GET_EXPENSES": {
        // Periodo y categoría interpretados por Bedrock; el backend valida, suma y redacta
        const result = await queryExpenses(userId, interpreted);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: false,
        });
      }

      case "GET_BUDGET": {
        // Números reales calculados por el backend (nunca por la IA)
        const result = await getBudgetFromChat(userId, interpreted);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: false,
        });
      }

      case "CREATE_BUDGET": {
        // El backend guarda y LUEGO redacta la respuesta: Voxa nunca dice
        // "creé el presupuesto" si no quedó guardado.
        const result = await createBudgetFromChat(userId, interpreted, pendingBudget);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: !result.saved,
        });
      }

      case "UPDATE_EXPENSE": {
        // Corregir un gasto ya guardado: el backend lo busca, valida y actualiza,
        // y redacta el mensaje con lo que realmente cambió.
        const result = await updateExpenseFromChat(userId, interpreted);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: !result.updated,
        });
      }

      case "DELETE_EXPENSE": {
        // Borrar un gasto ya guardado: el backend lo busca, lo borra y LUEGO lo dice
        const result = await deleteExpenseFromChat(userId, interpreted);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: !result.deleted,
        });
      }

      case "DELETE_BUDGET": {
        const result = await deleteBudgetFromChat(userId, interpreted);
        return response(200, {
          message: result.message,
          intent: interpreted.intent,
          data: result.data,
          needs_confirmation: !result.deleted,
        });
      }

      default: {
        // Si no había nada pendiente, Voxa no hizo nada: el modelo no puede decir que
        // canceló, borró o guardó algo (pasó con "olvídalo, cancela ese gasto")
        const nothingPending = !pending?.length && !pendingBudget;
        const claimsAction = CLAIMS_ACTION.test(interpreted.response_message);
        return response(200, {
          message:
            nothingPending && claimsAction
              ? 'No hice ningún cambio. Si quieres borrar un gasto ya guardado, dime "borra el último gasto".'
              : interpreted.response_message,
          intent: "UNKNOWN",
          data: null,
          needs_confirmation: false,
        });
      }
    }
  } catch (error) {
    if (error instanceof HttpError) {
      return response(error.status, { error: error.message });
    }
    console.error("[CHAT] Error:", error);

    // Nunca exponer detalles del error al cliente
    return response(500, {
      error: "Ocurrió un error interno. Por favor intenta de nuevo.",
    });
  }
};
