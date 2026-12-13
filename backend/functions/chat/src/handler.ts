import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { ChatMessageSchema, CreateTransactionSchema, PendingExpense } from "@voxa/shared";
import { interpretMessage } from "./bedrock";
import { saveTransaction, getTransactions } from "./dynamodb";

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

// ─── Helper: fechas en hora de Colombia ───────────────────────────────────────
// Lambda corre en UTC: sin esto, un gasto a las 8 p. m. en Colombia quedaría con
// la fecha del día siguiente.

const TIME_ZONE = "America/Bogota";

function todayString(): string {
  // en-CA formatea como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());
}

function currentMonthRange(): { from: string; to: string } {
  const [year, month] = todayString().split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return { from: `${year}-${mm}-01`, to: `${year}-${mm}-${String(lastDay).padStart(2, "0")}` };
}

// ─── Helper: formato de pesos ─────────────────────────────────────────────────

function formatCOP(value: number): string {
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    minimumFractionDigits: 0,
  }).format(value);
}

// ─── Helper: validar y guardar un gasto ───────────────────────────────────────
// Bedrock interpreta; aquí el backend valida con Zod y guarda.

async function saveExpense(userId: string, expense: PendingExpense) {
  const parsed = CreateTransactionSchema.safeParse({
    amount: expense.amount,
    currency: expense.currency || "COP",
    type: "EXPENSE",
    categoryId: expense.category || "OTHER",
    description: expense.description,
    date: expense.date || todayString(),
  });

  if (!parsed.success) {
    return { ok: false as const, error: parsed.error.issues[0].message };
  }

  if (parsed.data.date > todayString()) {
    return { ok: false as const, error: "La fecha no puede ser futura." };
  }

  const saved = await saveTransaction(userId, parsed.data);
  return { ok: true as const, saved };
}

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

    const { message, userId, pending, confirm } = validation.data;

    console.log(`[CHAT] userId=${userId} message="${message}" pending=${JSON.stringify(pending ?? null)} confirm=${!!confirm}`);

    // 2a. El usuario tocó "Confirmar": guardamos el gasto pendiente sin pasar por Bedrock
    if (confirm && pending) {
      const result = await saveExpense(userId, pending);
      if (!result.ok) {
        return response(200, {
          message: `No pude guardarlo: ${result.error}`,
          intent: "ADD_EXPENSE",
          data: pending,
          needs_confirmation: true,
        });
      }
      return response(200, {
        message: `Listo, registré ${formatCOP(result.saved.amount)}.`,
        intent: "ADD_EXPENSE",
        data: result.saved,
        needs_confirmation: false,
      });
    }

    // 2b. Enviar el mensaje (y el gasto pendiente, si hay) a Bedrock para interpretarlo
    const interpreted = await interpretMessage(message, { today: todayString(), pending });

    console.log(`[CHAT] intent=${interpreted.intent}`, interpreted);

    // 3. Actuar según la intención detectada
    switch (interpreted.intent) {
      case "ADD_EXPENSE": {
        // Datos interpretados, con la fecha ya resuelta para mostrarlos en la app
        const expense: PendingExpense = {
          amount: interpreted.amount,
          currency: interpreted.currency || "COP",
          category: interpreted.category,
          description: interpreted.description,
          date: interpreted.date || todayString(),
        };

        // Si falta información o hay ambigüedad, pedir confirmación
        if (interpreted.needs_confirmation || !interpreted.amount) {
          return response(200, {
            message: interpreted.response_message,
            intent: interpreted.intent,
            data: expense,
            needs_confirmation: true,
          });
        }

        const result = await saveExpense(userId, expense);

        if (!result.ok) {
          return response(200, {
            message: `Necesito más información. ${result.error}`,
            intent: interpreted.intent,
            data: expense,
            needs_confirmation: true,
          });
        }

        return response(200, {
          message: interpreted.response_message,
          intent: interpreted.intent,
          data: result.saved,
          needs_confirmation: false,
        });
      }

      case "GET_EXPENSES": {
        const { from, to } = currentMonthRange();
        const transactions = await getTransactions(userId, {
          fromDate: from,
          toDate: to,
        });

        const total = transactions
          .filter((t) => t.type === "EXPENSE")
          .reduce((sum, t) => sum + t.amount, 0);

        return response(200, {
          message: `Este mes has gastado ${formatCOP(total)} en ${transactions.length} movimientos.`,
          intent: interpreted.intent,
          data: { transactions, total, count: transactions.length },
          needs_confirmation: false,
        });
      }

      case "GET_BUDGET": {
        // Por ahora devolvemos un mensaje informativo hasta tener presupuestos
        return response(200, {
          message:
            "Aún no tienes presupuestos configurados. Puedes crear uno diciéndome: 'Crea un presupuesto de 300.000 pesos para alimentación'.",
          intent: interpreted.intent,
          data: null,
          needs_confirmation: false,
        });
      }

      case "CREATE_BUDGET": {
        return response(200, {
          message: interpreted.response_message,
          intent: interpreted.intent,
          data: interpreted,
          needs_confirmation: true,
        });
      }

      case "UPDATE_EXPENSE": {
        return response(200, {
          message: interpreted.response_message,
          intent: interpreted.intent,
          data: interpreted,
          needs_confirmation: true,
        });
      }

      default: {
        return response(200, {
          message: interpreted.response_message,
          intent: "UNKNOWN",
          data: null,
          needs_confirmation: false,
        });
      }
    }
  } catch (error) {
    console.error("[CHAT] Error:", error);

    // Nunca exponer detalles del error al cliente
    return response(500, {
      error: "Ocurrió un error interno. Por favor intenta de nuevo.",
    });
  }
};
