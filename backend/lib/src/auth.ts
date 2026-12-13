import { APIGatewayProxyEvent } from "aws-lambda";
import { HttpError } from "./http";

/**
 * Usuario de la petición, sacado del token de Cognito.
 *
 * API Gateway (el "portero") ya verificó la firma y la fecha del token antes de
 * llamar a la Lambda, y nos deja sus datos en requestContext.authorizer.claims.
 * `sub` es el identificador único y permanente del usuario en Cognito.
 * El cliente NUNCA envía su propio userId: solo vale lo que dice el token.
 */
export function userIdFrom(event: APIGatewayProxyEvent): string {
  const sub = event.requestContext?.authorizer?.claims?.sub;
  if (typeof sub !== "string" || !sub) {
    throw new HttpError(401, "Inicia sesión para continuar.");
  }
  return sub;
}
