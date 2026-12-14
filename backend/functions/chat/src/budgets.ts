// Presupuestos por voz. Usa el mismo código compartido que el panel web
// (backend/lib), así la app y el panel ven exactamente los mismos datos.
import { BedrockResponse, PendingBudget } from "@voxa/shared";
import { deleteBudget, getBudget, putBudget } from "../../../lib/src/db";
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
      data: { pendingBudget: { action: "create", amount: amount && amount > 0 ? amount : null, category: category?.id ?? null } },
    };
  }

  const { existing, status } = await saveBudget(userId, category.id, amount);
  const action = existing ? `Actualicé tu presupuesto mensual de ${category.name.toLowerCase()} a` : `Listo, creé un presupuesto mensual de`;
  const prefix = existing ? `${action} ${cop(status.limit)}.` : `${action} ${cop(status.limit)} para ${category.name.toLowerCase()}.`;
  const progress =
    status.spent > 0
      ? ` Este mes llevas ${cop(status.spent)}, el ${Math.round(status.percentUsed)}%.`
      : " Este mes aún no tienes gastos en esa categoría.";

  return { saved: true, message: prefix + progress, data: status };
}

/** Crea o actualiza el presupuesto de una categoría; devuelve si ya existía y su estado del mes. */
async function saveBudget(userId: string, categoryId: string, amount: number) {
  const now = new Date().toISOString();
  const existing = await getBudget(userId, categoryId);
  await putBudget(userId, {
    id: categoryId,
    userId,
    categoryId,
    limit: amount,
    currency: "COP",
    period: "MONTHLY",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  });
  const status = (await listBudgetStatus(userId, currentMonth())).find((b) => b.categoryId === categoryId)!;
  return { existing, status };
}

/**
 * Varios presupuestos en una frase ("100 mil para transporte y 300 mil para comida").
 * Guarda los completos; si a alguno le falta la categoría o el monto, pregunta por ese
 * (con pendingBudget, igual que con uno solo).
 */
export async function createBudgetsFromChat(userId: string, interpreted: BedrockResponse, pending?: PendingBudget | null) {
  const items = interpreted.budgets ?? [];
  if (items.length < 2) {
    const one = items[0];
    return createBudgetFromChat(userId, one ? { ...interpreted, category: one.category, amount: one.amount } : interpreted, pending);
  }

  const categories = await listCategories(userId);
  const name = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();
  const saved: string[] = [];
  let incomplete: { category: string | null; amount: number | null } | null = null;

  for (const item of items) {
    const category = categories.find((c) => c.id === item.category);
    const amount = item.amount && item.amount > 0 ? item.amount : null;
    if (!category || !amount) {
      incomplete ??= { category: category?.id ?? null, amount };
      continue;
    }
    const { status } = await saveBudget(userId, category.id, amount);
    saved.push(`${cop(status.limit)} para ${name(category.id)}`);
  }

  const savedText = saved.length ? `Listo, guardé ${saved.length === 1 ? "el presupuesto" : `${saved.length} presupuestos`}: ${saved.join(", ")}.` : "";
  if (!incomplete) return { saved: true, message: savedText, data: null };

  const question = !incomplete.category
    ? `¿Para qué categoría es el presupuesto${incomplete.amount ? ` de ${cop(incomplete.amount)}` : ""}?`
    : `¿De cuánto quieres el presupuesto de ${name(incomplete.category)}?`;
  return {
    saved: false,
    message: [savedText, question].filter(Boolean).join(" "),
    data: { pendingBudget: { action: "create", ...incomplete } },
  };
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

/** Borra el presupuesto de una o varias categorías y redacta el mensaje DESPUÉS de borrarlos. */
export async function deleteBudgetFromChat(userId: string, interpreted: BedrockResponse) {
  const [budgets, categories] = await Promise.all([listBudgetStatus(userId, currentMonth()), listCategories(userId)]);
  const name = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();

  if (budgets.length === 0) return { deleted: false, message: "No tienes presupuestos para borrar.", data: null };

  const list = budgets.map((b) => name(b.categoryId)).join(", ");
  const asked = [...new Set([...(interpreted.categories ?? []), ...(interpreted.category ? [interpreted.category] : [])])];

  // Sin categoría: si solo hay uno, es ese; si hay varios, preguntamos (y la app recuerda la pregunta)
  if (asked.length === 0 && budgets.length > 1) {
    return {
      deleted: false,
      message: `¿Cuál presupuesto borro? Tienes: ${list}.`,
      data: { pendingBudget: { action: "delete", amount: null, category: null } },
    };
  }

  const targets = asked.length === 0 ? budgets : budgets.filter((b) => asked.includes(b.categoryId));
  const missing = asked.filter((id) => !budgets.some((b) => b.categoryId === id));
  if (targets.length === 0) {
    return { deleted: false, message: `No tienes presupuesto para ${missing.map(name).join(" ni ")}. Tus presupuestos son: ${list}.`, data: null };
  }

  for (const b of targets) await deleteBudget(userId, b.categoryId);

  const names = targets.map((b) => `${name(b.categoryId)} (${cop(b.limit)})`);
  const message =
    (targets.length === 1
      ? `Listo, borré el presupuesto de ${names[0]}.`
      : `Listo, borré ${targets.length} presupuestos: ${names.join(", ")}.`) +
    (missing.length ? ` No tenías presupuesto para ${missing.map(name).join(" ni ")}.` : "") +
    " Tus gastos siguen guardados.";
  return { deleted: true, message, data: { items: targets } };
}
