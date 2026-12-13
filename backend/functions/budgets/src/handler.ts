import { CreateBudgetSchema, UpdateBudgetSchema } from "@voxa/shared";
import { json, parseBody, pathId } from "../../../lib/src/http";
import { createRouter, monthParam } from "../../../lib/src/router";
import { currentMonth } from "../../../lib/src/dates";
import { deleteBudget } from "../../../lib/src/db";
import { listBudgetStatus } from "../../../lib/src/budgets";
import { createBudget, updateBudget } from "./budgets";

// Un presupuesto mensual por categoría: el id del presupuesto es el categoryId.
export const handler = createRouter("BUDGETS", {
  "GET /budgets": async (event, userId) => {
    const month = monthParam(event);
    return json(200, { month, items: await listBudgetStatus(userId, month) });
  },

  "POST /budgets": async (event, userId) =>
    json(201, await createBudget(userId, parseBody(event, CreateBudgetSchema), currentMonth())),

  "PATCH /budgets/{id}": async (event, userId) => {
    const { limit } = parseBody(event, UpdateBudgetSchema);
    return json(200, await updateBudget(userId, pathId(event), limit, currentMonth()));
  },

  "DELETE /budgets/{id}": async (event, userId) => {
    await deleteBudget(userId, pathId(event));
    return json(200, { deleted: true });
  },
});
