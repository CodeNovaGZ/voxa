import { listTransactions } from "../../../lib/src/db";
import { listCategories } from "../../../lib/src/categories";
import { listBudgetStatus, spentByCategory } from "../../../lib/src/budgets";
import { daysInMonth, elapsedDays, monthRange } from "../../../lib/src/dates";

/** Todos los números del dashboard, calculados en el backend. */
export async function getSummary(userId: string, month: string) {
  const transactions = await listTransactions(userId, monthRange(month));
  const [categories, budgets] = await Promise.all([
    listCategories(userId),
    listBudgetStatus(userId, month, transactions),
  ]);

  const expenses = transactions.filter((t) => t.type === "EXPENSE");
  const totalSpent = expenses.reduce((sum, t) => sum + t.amount, 0);
  const totalBudget = budgets.reduce((sum, b) => sum + b.limit, 0);
  const spentInBudgeted = budgets.reduce((sum, b) => sum + b.spent, 0);

  // Distribución por categoría (de mayor a menor)
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const byCategory = [...spentByCategory(expenses).entries()]
    .map(([categoryId, total]) => {
      const c = categoryById.get(categoryId);
      return {
        categoryId,
        name: c?.name ?? categoryId,
        color: c?.color ?? "#6b7280",
        icon: c?.icon ?? null,
        total,
        percent: totalSpent > 0 ? Math.round((total / totalSpent) * 1000) / 10 : 0,
      };
    })
    .sort((a, b) => b.total - a.total);

  // Evolución diaria (todos los días del mes hasta hoy, incluso los de $0)
  const perDay = new Map<string, number>();
  for (const t of expenses) perDay.set(t.date, (perDay.get(t.date) ?? 0) + t.amount);
  const days = Math.max(elapsedDays(month), 0);
  const daily = Array.from({ length: days }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, "0")}`;
    return { date, total: perDay.get(date) ?? 0 };
  });

  return {
    month,
    totalSpent,
    transactionCount: expenses.length,
    totalBudget,
    // Saldo disponible: lo que queda en las categorías con presupuesto
    budgetRemaining: totalBudget - spentInBudgeted,
    dailyAverage: days > 0 ? Math.round(totalSpent / days) : 0,
    daysInMonth: daysInMonth(month),
    byCategory,
    daily,
    nearLimit: budgets.filter((b) => b.status !== "OK"),
  };
}
