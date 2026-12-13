import { json } from "../../../lib/src/http";
import { createRouter, monthParam, USER_ID } from "../../../lib/src/router";
import { getSummary } from "./summary";
import { getInsights } from "./insights";

// Análisis para el dashboard: números calculados (summary) y hallazgos con IA (insights).
export const handler = createRouter("INSIGHTS", {
  "GET /summary": async (event) => json(200, await getSummary(USER_ID, monthParam(event))),

  "GET /insights": async (event) => json(200, await getInsights(USER_ID, monthParam(event))),
});
