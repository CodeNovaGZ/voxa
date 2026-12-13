import { json } from "../../../lib/src/http";
import { createRouter, monthParam } from "../../../lib/src/router";
import { getSummary } from "./summary";
import { getInsights } from "./insights";

// Análisis para el dashboard: números calculados (summary) y hallazgos con IA (insights).
export const handler = createRouter("INSIGHTS", {
  "GET /summary": async (event, userId) => json(200, await getSummary(userId, monthParam(event))),

  "GET /insights": async (event, userId) => json(200, await getInsights(userId, monthParam(event))),
});
