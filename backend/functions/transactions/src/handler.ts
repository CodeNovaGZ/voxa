import { CreateTransactionSchema, UpdateTransactionSchema } from "@voxa/shared";
import { HttpError, json, parseBody, pathId, query } from "../../../lib/src/http";
import { assertNotFuture, createRouter, monthParam } from "../../../lib/src/router";
import { isValidDate, monthRange } from "../../../lib/src/dates";
import { requireCategory } from "../../../lib/src/categories";
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "../../../lib/src/db";

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export const handler = createRouter("TRANSACTIONS", {
  // Filtros: ?month=YYYY-MM  o  ?from=YYYY-MM-DD&to=YYYY-MM-DD, ?categoryId=, ?q= (texto)
  "GET /transactions": async (event, userId) => {
    const from = query(event, "from");
    const to = query(event, "to");
    let range: { from: string; to: string };
    if (from || to) {
      if (!from || !to || !isValidDate(from) || !isValidDate(to) || from > to) {
        throw new HttpError(400, "from y to deben ser fechas YYYY-MM-DD válidas y from <= to");
      }
      range = { from, to };
    } else {
      range = monthRange(monthParam(event));
    }

    const categoryId = query(event, "categoryId");
    const q = query(event, "q");

    let items = await listTransactions(userId, range);
    if (categoryId) items = items.filter((t) => t.categoryId === categoryId);
    if (q) items = items.filter((t) => normalize(t.description ?? "").includes(normalize(q)));

    const total = items.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amount, 0);
    return json(200, { items, count: items.length, total, range });
  },

  "POST /transactions": async (event, userId) => {
    const data = parseBody(event, CreateTransactionSchema);
    if (!isValidDate(data.date)) throw new HttpError(400, "La fecha no es válida");
    assertNotFuture(data.date);
    await requireCategory(userId, data.categoryId);
    return json(201, await createTransaction(userId, data));
  },

  "PATCH /transactions/{id}": async (event, userId) => {
    const changes = parseBody(event, UpdateTransactionSchema);
    if (changes.date !== undefined) {
      if (!isValidDate(changes.date)) throw new HttpError(400, "La fecha no es válida");
      assertNotFuture(changes.date);
    }
    if (changes.categoryId !== undefined) await requireCategory(userId, changes.categoryId);
    return json(200, await updateTransaction(userId, pathId(event), changes));
  },

  "DELETE /transactions/{id}": async (event, userId) => {
    await deleteTransaction(userId, pathId(event));
    return json(200, { deleted: true });
  },
});
