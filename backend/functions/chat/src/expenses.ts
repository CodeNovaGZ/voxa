// Consultar y corregir gastos por voz. Usa el mismo código compartido que el
// panel web (backend/lib): la app y el panel ven exactamente los mismos datos.
import { BedrockResponse, Transaction } from "@voxa/shared";
import { deleteTransaction, listTransactions, updateTransaction } from "../../../lib/src/db";
import { listCategories } from "../../../lib/src/categories";
import { isValidDate, monthRange, previousMonth, todayString } from "../../../lib/src/dates";

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export const cop = (n: number) => "$" + Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

function dayLabel(date: string): string {
  const [, m, d] = date.split("-").map(Number);
  return `${d} de ${MONTHS[m - 1]}`;
}

function shiftDays(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Texto natural del periodo: "hoy", "ayer", "este mes", "en noviembre", "entre el 7 y el 13 de diciembre". */
function periodLabel(from: string, to: string): string {
  const today = todayString();
  if (from === to) {
    if (from === today) return "hoy";
    if (from === shiftDays(today, -1)) return "ayer";
    return `el ${dayLabel(from)}`;
  }
  // Lunes de esta semana (getUTCDay: 0 = domingo)
  const weekday = new Date(`${today}T12:00:00Z`).getUTCDay();
  const monday = shiftDays(today, -((weekday + 6) % 7));
  if (from === monday && to === today) return "esta semana";
  if (from === shiftDays(monday, -7) && to === shiftDays(monday, -1)) return "la semana pasada";

  const month = from.slice(0, 7);
  const range = monthRange(month);
  if (from === range.from && to.slice(0, 7) === month && (to === range.to || to === today)) {
    if (month === today.slice(0, 7)) return "este mes";
    const year = month.slice(0, 4) === today.slice(0, 4) ? "" : ` de ${month.slice(0, 4)}`;
    return `en ${MONTHS[Number(month.slice(5, 7)) - 1]}${year}`;
  }
  return `entre el ${dayLabel(from)} y el ${dayLabel(to)}`;
}

// ─── Consultar gastos (por periodo y/o categoría) ─────────────────────────────

export async function queryExpenses(userId: string, interpreted: BedrockResponse) {
  const today = todayString();

  // Rango interpretado por Bedrock, validado aquí. Sin periodo -> este mes.
  let from = interpreted.date_from && isValidDate(interpreted.date_from) ? interpreted.date_from : monthRange(today.slice(0, 7)).from;
  let to = interpreted.date_to && isValidDate(interpreted.date_to) ? interpreted.date_to : today;
  if (to > today) to = today; // nunca consultamos el futuro
  if (from > to) [from, to] = [to, from];

  const categories = await listCategories(userId);
  const category = interpreted.category ? categories.find((c) => c.id === interpreted.category) : undefined;
  const nameOf = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();

  const all = (await listTransactions(userId, { from, to })).filter((t) => t.type === "EXPENSE");
  const items = category ? all.filter((t) => t.categoryId === category.id) : all;
  const total = items.reduce((s, t) => s + t.amount, 0);

  const period = periodLabel(from, to);
  const where = category ? ` en ${category.name.toLowerCase()}` : "";
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  let message: string;
  if (items.length === 0) {
    message = `No tienes gastos${where} ${period}.`;
  } else {
    const count = items.length === 1 ? "1 movimiento" : `${items.length} movimientos`;
    // Periodo que sigue abierto ("hoy", "este mes") -> "has gastado"; periodo cerrado -> "gastaste"
    const verb = ["hoy", "esta semana", "este mes"].includes(period) ? "has gastado" : "gastaste";
    message = `${capital(period)} ${verb} ${cop(total)}${where}, en ${count}.`;
    // Sin categoría: contamos en qué se fue la mayor parte
    if (!category && items.length > 1) {
      const byCat = new Map<string, number>();
      for (const t of items) byCat.set(t.categoryId, (byCat.get(t.categoryId) ?? 0) + t.amount);
      const [topId, topTotal] = [...byCat.entries()].sort((a, b) => b[1] - a[1])[0];
      if (byCat.size > 1) message += ` Lo que más pesa es ${nameOf(topId)}, con ${cop(topTotal)}.`;
    }
  }

  return { message, data: { range: { from, to }, categoryId: category?.id ?? null, total, count: items.length, transactions: items } };
}

// ─── Corregir un gasto ya guardado ────────────────────────────────────────────

/** Gastos de este mes y el anterior, del registrado más recientemente al más antiguo. */
async function recentExpenses(userId: string): Promise<Transaction[]> {
  const today = todayString();
  const from = monthRange(previousMonth(today.slice(0, 7))).from;
  return (await listTransactions(userId, { from, to: today }))
    .filter((t) => t.type === "EXPENSE")
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Gasto reciente al que se refiere el usuario: el que coincida con lo que dijo
 * ("la gasolina") o, si no dijo nada ("ese", "el último"), el último registrado.
 * Busca en este mes y el anterior, del más reciente al más antiguo.
 */
async function findRecentExpense(
  userId: string,
  targetDescription: string | null | undefined,
  nameOf: (id: string) => string,
  verb: string
): Promise<{ ok: true; target: Transaction } | { ok: false; message: string }> {
  const recent = await recentExpenses(userId);
  if (recent.length === 0) return { ok: false, message: `No encontré gastos recientes para ${verb}.` };

  const hint = targetDescription ? normalize(targetDescription) : "";
  if (!hint) return { ok: true, target: recent[0] };
  const target = recent.find(
    (t) => normalize(t.description ?? "").includes(hint) || normalize(nameOf(t.categoryId)).includes(hint)
  );
  return target
    ? { ok: true, target }
    : { ok: false, message: `No encontré un gasto reciente de "${targetDescription}". ¿Cuál quieres ${verb}?` };
}

// Tope de gastos borrados en una sola frase (un error de transcripción no puede borrar todo)
const MAX_DELETE = 10;

/**
 * Borra uno o varios gastos ya guardados ("cancela ese gasto", "borra los últimos 3",
 * "borra el café y el taxi") y redacta el mensaje DESPUÉS de borrarlos.
 */
export async function deleteExpenseFromChat(userId: string, interpreted: BedrockResponse) {
  const categories = await listCategories(userId);
  const nameOf = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();
  const labelOf = (t: Transaction) => (t.description || nameOf(t.categoryId)).toLowerCase();

  let targets: Transaction[] = [];
  const names = (interpreted.target_descriptions ?? []).filter((d) => d.trim());

  if (names.length > 1) {
    // Varios por nombre: todos deben existir, o no se borra ninguno
    for (const name of names) {
      const found = await findRecentExpense(userId, name, nameOf, "borrar");
      if (!found.ok) return { deleted: false, message: `${found.message} No borré nada.`, data: null };
      if (!targets.some((t) => t.id === found.target.id)) targets.push(found.target);
    }
  } else if (interpreted.count && interpreted.count > 1) {
    // Los últimos N
    if (interpreted.count > MAX_DELETE) {
      return { deleted: false, message: `Por seguridad borro como máximo ${MAX_DELETE} gastos a la vez. Puedes borrar más desde el panel web.`, data: null };
    }
    const recent = await recentExpenses(userId);
    if (recent.length === 0) return { deleted: false, message: "No encontré gastos recientes para borrar.", data: null };
    targets = recent.slice(0, interpreted.count);
  } else {
    const found = await findRecentExpense(userId, names[0] ?? interpreted.target_description, nameOf, "borrar");
    if (!found.ok) return { deleted: false, message: found.message, data: null };
    targets = [found.target];
  }

  for (const t of targets) await deleteTransaction(userId, t.id);

  const total = targets.reduce((sum, t) => sum + t.amount, 0);
  const message =
    targets.length === 1
      ? `Listo, borré el gasto de ${labelOf(targets[0])} por ${cop(targets[0].amount)}.`
      : `Listo, borré ${targets.length} gastos por ${cop(total)}: ${targets.map((t) => `${labelOf(t)} (${cop(t.amount)})`).join(", ")}.` +
        (interpreted.count && interpreted.count > targets.length ? ` Solo había ${targets.length} recientes.` : "");
  return { deleted: true, message, data: { transactions: targets } };
}

export async function updateExpenseFromChat(userId: string, interpreted: BedrockResponse) {
  const today = todayString();
  const categories = await listCategories(userId);
  const nameOf = (id: string) => (categories.find((c) => c.id === id)?.name ?? id).toLowerCase();

  const found = await findRecentExpense(userId, interpreted.target_description, nameOf, "corregir");
  if (!found.ok) return { updated: false, message: found.message, data: null };
  const target = found.target;

  // Cambios pedidos, validados aquí (Bedrock solo los interpreta)
  const changes: Partial<Pick<Transaction, "amount" | "categoryId" | "description" | "date">> = {};
  if (interpreted.amount && interpreted.amount > 0) changes.amount = interpreted.amount;
  if (interpreted.category) {
    if (!categories.some((c) => c.id === interpreted.category)) {
      return { updated: false, message: "No reconozco esa categoría. ¿A cuál la cambio?", data: null };
    }
    changes.categoryId = interpreted.category;
  }
  if (interpreted.description) changes.description = interpreted.description;
  if (interpreted.date) {
    if (!isValidDate(interpreted.date) || interpreted.date > today) {
      return { updated: false, message: "Esa fecha no es válida o es futura. ¿Qué fecha fue?", data: null };
    }
    changes.date = interpreted.date;
  }

  const label = target.description || nameOf(target.categoryId);
  if (Object.keys(changes).length === 0) {
    return { updated: false, message: `¿Qué quieres cambiar del gasto de ${label.toLowerCase()} por ${cop(target.amount)}?`, data: null };
  }

  const updated = await updateTransaction(userId, target.id, changes);

  // Mensaje escrito por el backend con lo que realmente cambió
  const parts: string[] = [];
  if (changes.amount !== undefined) parts.push(`ahora es ${cop(updated.amount)} (antes ${cop(target.amount)})`);
  if (changes.categoryId) parts.push(`la categoría ahora es ${nameOf(updated.categoryId)}`);
  if (changes.date) parts.push(`la fecha ahora es el ${dayLabel(updated.date)}`);
  if (changes.description) parts.push(`la descripción ahora es "${updated.description}"`);

  return {
    updated: true,
    message: `Listo, corregí el gasto de ${label.toLowerCase()}: ${parts.join(", ")}.`,
    data: { transactions: [updated] },
  };
}
