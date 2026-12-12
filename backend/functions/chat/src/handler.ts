import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { ChatMessageSchema, CreateTransactionSchema } from "@voxa/shared";
import { interpretMessage } from "./bedrock";
import { saveTransaction, getTransactions, getTotalSpent } from "./dynamodb";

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

// ─── Helper: fecha actual en formato YYYY-MM-DD ───────────────────────────────

function todayString(): string {
  return new Date().toISOString().split("T")[0];
}

// ─── Helper: inicio y fin del mes actual ──────────────────────────────────────

function currentMonthRange(): { from: string; to: string } {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1)
    .toISOString()
    .split("T")[0];
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    .toISOString()
    .split("T")[0];
  return { from, to };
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

    const { message, userId } = validation.data;

    console.log(`[CHAT] userId=${userId} message="${message}"`);

    // 2. Enviar el mensaje a Bedrock para interpretarlo
    const interpreted = await interpretMessage(message);

    console.log(`[CHAT] intent=${interpreted.intent}`, interpreted);

    // 3. Actuar según la intención detectada
    switch (interpreted.intent) {
      case "ADD_EXPENSE": {
        // Si falta información o hay ambigüedad, pedir confirmación
        if (interpreted.needs_confirmation || !interpreted.amount) {
          return response(200, {
            message: interpreted.response_message,
            intent: interpreted.intent,
            data: interpreted,
            needs_confirmation: true,
          });
        }

        // Validar los datos antes de guardar
        const transactionData = CreateTransactionSchema.safeParse({
          amount: interpreted.amount,
          currency: interpreted.currency || "COP",
          type: "EXPENSE",
          categoryId: interpreted.category || "OTHER",
          description: interpreted.description,
          date: interpreted.date || todayString(),
        });

        if (!transactionData.success) {
          return response(200, {
            message: `Necesito más información. ${transactionData.error.issues[0].message}`,
            intent: "UNKNOWN",
            needs_confirmation: true,
          });
        }

        // Guardar en DynamoDB
        const saved = await saveTransaction(userId, transactionData.data);

        return response(200, {
          message: interpreted.response_message,
          intent: interpreted.intent,
          data: saved,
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

        const formattedTotal = new Intl.NumberFormat("es-CO", {
          style: "currency",
          currency: "COP",
          minimumFractionDigits: 0,
        }).format(total);

        return response(200, {
          message: `Este mes has gastado ${formattedTotal} en ${transactions.length} movimientos.`,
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
