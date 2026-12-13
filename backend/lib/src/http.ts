import { APIGatewayProxyEvent, APIGatewayProxyResult } from "aws-lambda";
import { ZodType } from "zod";

// ─── Respuesta HTTP estandarizada (con CORS para la app web) ──────────────────

export function json(statusCode: number, body: unknown): APIGatewayProxyResult {
  return {
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type,Authorization",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    },
    body: JSON.stringify(body),
  };
}

// ─── Error con código HTTP ────────────────────────────────────────────────────
// Lanzar `new HttpError(404, "...")` en cualquier parte corta la petición
// y el handler lo convierte en una respuesta con ese código.

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown
  ) {
    super(message);
  }
}

// ─── Leer y validar el body con un esquema Zod ────────────────────────────────

export function parseBody<T>(event: APIGatewayProxyEvent, schema: ZodType<T, any, any>): T {
  let raw: unknown;
  try {
    raw = JSON.parse(event.body || "{}");
  } catch {
    throw new HttpError(400, "El body no es JSON válido");
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    throw new HttpError(400, result.error.issues[0]?.message ?? "Datos inválidos", result.error.flatten());
  }
  return result.data;
}

export function pathId(event: APIGatewayProxyEvent): string {
  const id = event.pathParameters?.id;
  if (!id) throw new HttpError(400, "Falta el id en la ruta");
  return decodeURIComponent(id);
}

export function query(event: APIGatewayProxyEvent, name: string): string | undefined {
  const value = event.queryStringParameters?.[name];
  return value === undefined || value === "" ? undefined : value;
}
