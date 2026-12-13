import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { HttpError, json, query } from "./http";
import { currentMonth, isValidMonth, todayString } from "./dates";
import { userIdFrom } from "./auth";

/** Cada ruta recibe la petición y el usuario autenticado (sacado del token, ver auth.ts). */
export type Route = (event: APIGatewayProxyEvent, userId: string) => Promise<APIGatewayProxyResult>;

/**
 * Crea el handler de una Lambda a partir de sus rutas: { "GET /budgets": fn, ... }.
 * event.resource trae la ruta tal como está en template.yaml (con {id}).
 * Se encarga del preflight CORS, rutas inexistentes, el usuario autenticado y errores.
 */
export function createRouter(name: string, routes: Record<string, Route>) {
  return async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    if (event.httpMethod === "OPTIONS") return json(200, {});

    const key = `${event.httpMethod} ${event.resource}`;
    console.log(`[${name}] ${key}`, event.pathParameters ?? "", event.queryStringParameters ?? "");

    const route = routes[key];
    if (!route) return json(404, { error: `Ruta no encontrada: ${key}` });

    try {
      return await route(event, userIdFrom(event));
    } catch (err) {
      if (err instanceof HttpError) {
        return json(err.status, { error: err.message, details: err.details });
      }
      console.error(`[${name}] Error en ${key}:`, err);
      return json(500, { error: "Ocurrió un error interno. Por favor intenta de nuevo." });
    }
  };
}

/** ?month=YYYY-MM (por defecto, el mes actual) */
export function monthParam(event: APIGatewayProxyEvent): string {
  const month = query(event, "month") ?? currentMonth();
  if (!isValidMonth(month)) throw new HttpError(400, "month debe tener formato YYYY-MM");
  return month;
}

export function assertNotFuture(date: string) {
  if (date > todayString()) throw new HttpError(400, "La fecha no puede ser futura");
}
