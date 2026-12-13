// Presupuestos por voz. Usa el mismo código compartido que el panel web
// (backend/lib), así la app y el panel ven exactamente los mismos datos.
import { BedrockResponse, PendingBudget } from "@voxa/shared";
import { getBudget, putBudget } from "../../../lib/src/db";
import { listBudgetStatus } from "../../../lib/src/budgets";
import { listCategories } from "../../../lib/src/categories";
import { currentMonth } from "../../../lib/src/dates";

const cop = (n: number) => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/**
 * Crea (o actualiza) el presupuesto mensual de una categoría y devuelve el mensaje para el usuario.
 * `pending` = lo que ya se sabía de la pregunta anterior (si el usuario solo dijo la categoría o el monto).
 */
export async function createBudgetFromChat(userId: string, interpreted: BedrockResponse, pending?: PendingBudget | null) {
  const categories = await listCategories(userId);
  // Lo nuevo manda; lo que falta sale del presupuesto pendiente
  const amount = interpreted.amount ?? pending?.amount ?? null;
  const category = categories.find((c) => c.id === (interpreted.category ?? pending?.category));

  // Falta información: el backend pregunta en lugar de inventar, y devuelve lo que ya sabe
  // para que la app lo reenvíe con la respuesta del usuario
  if (!amount || amount <= 0 || !category) {
    return {
      saved: false,
      message: !category
        ? amount
          ? `¿Para qué categoría es el presupuesto de ${cop(amount)}? Por ejemplo: alimentación, transporte o entretenimiento.`
          : "¿Para qué categoría quieres el presupuesto? Por ejemplo: alimentación, transporte o entretenimiento."
        : `¿De cuánto quieres el presupuesto mensual para ${category.name.toLowerCase()}?`,
      data: { pendingBudget: { amount: amount && amount > 0 ? amount : null, category: category?.id ?? null } },
    };
  }

  const now = new Date().toISOString();
  const existing = await getBudget(userId, category.id);
  await putBudget(userId, {
    id: category.id,
    userId,
    categoryId: category.id,
    limit: amount,
    currency: "COP",
    period: "MONTHLY",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });

  const status = (await listBudgetStatus(userId, currentMonth())).find((b) => b.categoryId === category.id)!;
  const action = existing ? `Actualicé tu presupuesto mensual de ${category.name.toLowerCase()} a` : `Listo, creé un presupuesto mensual de`;
  const prefix = existing ? `${action} ${cop(status.limit)}.` : `${action} ${cop(status.limit)} para ${category.name.toLowerCase()}.`;
  const progress =
    status.spent > 0
      ? ` Este mes llevas ${cop(status.spent)}, el ${Math.round(status.percentUsed)}%.`
      : " Este mes aún no tienes gastos en esa categoría.";

  return { saved: true, message: prefix + progress, data: status };
}

/** Responde con el estado real de los presupuestos (de una categoría o de todos). */
export async function getBudgetFromChat(userId: string, interpreted: BedrockResponse) {
  const [budgets, categories] = await Promise.all([
    listBudgetStatus(userId, currentMonth()),
    listCategories(userId),
  ]);
  const name = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();

  if (budgets.length === 0) {
    return {
      message: "Aún no tienes presupuestos. Puedes decirme, por ejemplo: crea un presupuesto de 300.000 pesos para alimentación.",
      data: { items: [] },
    };
  }

  // Pregunta por una categoría concreta
  if (interpreted.category) {
    const b = budgets.find((x) => x.categoryId === interpreted.category);
    if (!b) {
      return {
        message: `No tienes presupuesto para ${name(interpreted.category)}. ¿Quieres que cree uno? Dime de cuánto.`,
        data: { items: [] },
      };
    }
    const message =
      b.remaining >= 0
        ? `Para ${name(b.categoryId)} te quedan ${cop(b.remaining)} de ${cop(b.limit)}. Llevas el ${Math.round(b.percentUsed)}%.`
        : `Ya superaste el presupuesto de ${name(b.categoryId)} por ${cop(-b.remaining)}. Llevas ${cop(b.spent)} de ${cop(b.limit)}.`;
    return { message, data: { items: [b] } };
  }

  // Pregunta general: total disponible + los que requieren atención
  const limit = budgets.reduce((s, b) => s + b.limit, 0);
  const spent = budgets.reduce((s, b) => s + b.spent, 0);
  const alerts = budgets.filter((b) => b.status !== "OK").map((b) => name(b.categoryId));
  let message =
    budgets.length === 1
      ? `Tienes un presupuesto, de ${name(budgets[0].categoryId)}: te quedan ${cop(limit - spent)} de ${cop(limit)}.`
      : `En total te quedan ${cop(limit - spent)} de ${cop(limit)} en tus ${budgets.length} presupuestos.`;
  if (alerts.length) message += ` Ojo con ${alerts.join(" y ")}: ${alerts.length === 1 ? "está" : "están"} cerca o por encima del límite.`;
  return { message, data: { items: budgets } };
}
