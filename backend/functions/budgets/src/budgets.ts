import { BudgetStatus, CreateBudget } from "@voxa/shared";
import { getBudget, putBudget, StoredBudget } from "../../../lib/src/db";
import { listBudgetStatus } from "../../../lib/src/budgets";
import { requireCategory } from "../../../lib/src/categories";
import { HttpError } from "../../../lib/src/http";

export async function createBudget(userId: string, data: CreateBudget, month: string): Promise<BudgetStatus> {
  if (data.period !== "MONTHLY") {
    throw new HttpError(400, "Por ahora solo se admiten presupuestos mensuales");
  }
  await requireCategory(userId, data.categoryId);

  const now = new Date().toISOString();
  const budget: StoredBudget = {
    id: data.categoryId,
    userId,
    categoryId: data.categoryId,
    limit: data.limit,
    currency: data.currency,
    period: "MONTHLY",
    createdAt: now,
    updatedAt: now,
  };
  await putBudget(userId, budget, true);
  return (await listBudgetStatus(userId, month)).find((b) => b.id === budget.id)!;
}

export async function updateBudget(userId: string, categoryId: string, limit: number, month: string) {
  const existing = await getBudget(userId, categoryId);
  if (!existing) throw new HttpError(404, "Presupuesto no encontrado");
  await putBudget(userId, { ...existing, limit, updatedAt: new Date().toISOString() });
  return (await listBudgetStatus(userId, month)).find((b) => b.id === categoryId)!;
}

