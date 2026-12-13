import { CreateBudgetSchema, UpdateBudgetSchema } from "@voxa/shared";
import { json, parseBody, pathId } from "../../../lib/src/http";
import { createRouter, monthParam, USER_ID } from "../../../lib/src/router";
import { currentMonth } from "../../../lib/src/dates";
import { deleteBudget } from "../../../lib/src/db";
import { listBudgetStatus } from "../../../lib/src/budgets";
import { createBudget, updateBudget } from "./budgets";

// Un presupuesto mensual por categoría: el id del presupuesto es el categoryId.
export const handler = createRouter("BUDGETS", {
  "GET /budgets": async (event) => {
    const month = monthParam(event);
    return json(200, { month, items: await listBudgetStatus(USER_ID, month) });
  },

  "POST /budgets": async (event) =>
    json(201, await createBudget(USER_ID, parseBody(event, CreateBudgetSchema), currentMonth())),

  "PATCH /budgets/{id}": async (event) => {
    const { limit } = parseBody(event, UpdateBudgetSchema);
    return json(200, await updateBudget(USER_ID, pathId(event), limit, currentMonth()));
  },

  "DELETE /budgets/{id}": async (event) => {
    await deleteBudget(USER_ID, pathId(event));
    return json(200, { deleted: true });
  },
});
