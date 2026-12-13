import { BudgetStatus, Transaction } from "@voxa/shared";
import { listBudgets, listTransactions, StoredBudget } from "./db";
import { monthRange } from "./dates";

const WARNING_PERCENT = 80;

/** Suma de gastos por categoría */
export function spentByCategory(transactions: Transaction[]): Map<string, number> {
  const totals = new Map<string, number>();
  for (const t of transactions) {
    if (t.type !== "EXPENSE") continue;
    totals.set(t.categoryId, (totals.get(t.categoryId) ?? 0) + t.amount);
  }
  return totals;
}

/** Combina un presupuesto con lo gastado: % usado, saldo y estado. */
export function toStatus(budget: StoredBudget, spent: number): BudgetStatus {
  const percentUsed = budget.limit > 0 ? Math.round((spent / budget.limit) * 1000) / 10 : 0;
  return {
    id: budget.categoryId,
    categoryId: budget.categoryId,
    limit: budget.limit,
    currency: budget.currency,
    period: budget.period,
    spent,
    remaining: budget.limit - spent,
    percentUsed,
    status: percentUsed >= 100 ? "EXCEEDED" : percentUsed >= WARNING_PERCENT ? "WARNING" : "OK",
  };
}

/** Presupuestos del usuario con el gasto del mes indicado. */
export async function listBudgetStatus(
  userId: string,
  month: string,
  transactions?: Transaction[]
): Promise<BudgetStatus[]> {
  const [budgets, txs] = await Promise.all([
    listBudgets(userId),
    transactions ? Promise.resolve(transactions) : listTransactions(userId, monthRange(month)),
  ]);
  const spent = spentByCategory(txs);
  return budgets
    .map((b) => toStatus(b, spent.get(b.categoryId) ?? 0))
    .sort((a, b) => b.percentUsed - a.percentUsed);
}
