import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  QueryCommand,
  QueryCommandInput,
  TransactWriteCommand,
} from "@aws-sdk/lib-dynamodb";
import { randomUUID } from "crypto";
import { Category, CreateTransaction, Transaction } from "@voxa/shared";
import { HttpError } from "./http";

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-2" });
const docClient = DynamoDBDocumentClient.from(client, {
  marshallOptions: { removeUndefinedValues: true },
});

const TABLE_NAME = process.env.TABLE_NAME || "Voxa-Main";

// Diseño de una sola tabla: todo lo del usuario comparte la misma PK.
//   PK = USER#001
//   SK = TRANSACTION#2026-12-13#<uuid>  → gastos (ordenados por fecha)
//   SK = CATEGORY#<id>                  → categorías propias o personalizadas
//   SK = BUDGET#<categoryId>            → un presupuesto mensual por categoría
const pk = (userId: string) => `USER#${userId}`;

// Quita las claves internas antes de devolver un registro al cliente
function clean<T>(item: Record<string, unknown>): T {
  const { PK, SK, ...rest } = item;
  return rest as T;
}

// DynamoDB devuelve como máximo 1 MB por consulta: seguimos pidiendo
// páginas hasta que no queden más (LastEvaluatedKey vacío).
async function queryAll(input: QueryCommandInput): Promise<Record<string, unknown>[]> {
  const items: Record<string, unknown>[] = [];
  let startKey: Record<string, unknown> | undefined;
  do {
    const result = await docClient.send(new QueryCommand({ ...input, ExclusiveStartKey: startKey }));
    items.push(...((result.Items as Record<string, unknown>[]) ?? []));
    startKey = result.LastEvaluatedKey;
  } while (startKey);
  return items;
}

// ─── Transacciones ────────────────────────────────────────────────────────────

export async function listTransactions(
  userId: string,
  range: { from: string; to: string }
): Promise<Transaction[]> {
  const items = await queryAll({
    TableName: TABLE_NAME,
    KeyConditionExpression: "PK = :pk AND SK BETWEEN :from AND :to",
    ExpressionAttributeValues: {
      ":pk": pk(userId),
      ":from": `TRANSACTION#${range.from}`,
      ":to": `TRANSACTION#${range.to}#~`, // "~" va después de cualquier uuid
    },
    ScanIndexForward: false, // más recientes primero
  });
  return items.map((i) => clean<Transaction>(i));
}

/** Busca un movimiento por id (devuelve también PK/SK para poder editarlo). */
async function findTransaction(userId: string, id: string) {
  const items = await queryAll({
    TableName: TABLE_NAME,
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
    FilterExpression: "id = :id",
    ExpressionAttributeValues: { ":pk": pk(userId), ":prefix": "TRANSACTION#", ":id": id },
  });
  if (!items[0]) throw new HttpError(404, "Movimiento no encontrado");
  return items[0] as Transaction & { PK: string; SK: string };
}

export async function createTransaction(userId: string, data: CreateTransaction): Promise<Transaction> {
  const id = randomUUID();
  const now = new Date().toISOString();
  const item = {
    PK: pk(userId),
    SK: `TRANSACTION#${data.date}#${id}`,
    id,
    userId,
    type: data.type,
    amount: data.amount,
    currency: data.currency,
    categoryId: data.categoryId,
    description: data.description || "",
    date: data.date,
    createdAt: now,
    updatedAt: now,
  };
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: item,
      ConditionExpression: "attribute_not_exists(SK)",
    })
  );
  return clean<Transaction>(item);
}

export async function updateTransaction(
  userId: string,
  id: string,
  changes: Partial<CreateTransaction>
): Promise<Transaction> {
  const existing = await findTransaction(userId, id);
  const updated = {
    ...existing,
    ...Object.fromEntries(Object.entries(changes).filter(([, v]) => v !== undefined)),
    updatedAt: new Date().toISOString(),
  };

  if (updated.date === existing.date) {
    await docClient.send(new PutCommand({ TableName: TABLE_NAME, Item: updated }));
  } else {
    // La fecha forma parte de la SK: hay que borrar el registro viejo y crear
    // uno nuevo. TransactWrite hace las dos cosas juntas (o ninguna).
    updated.SK = `TRANSACTION#${updated.date}#${id}`;
    await docClient.send(
      new TransactWriteCommand({
        TransactItems: [
          { Delete: { TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } } },
          { Put: { TableName: TABLE_NAME, Item: updated } },
        ],
      })
    );
  }
  return clean<Transaction>(updated);
}

export async function deleteTransaction(userId: string, id: string): Promise<void> {
  const existing = await findTransaction(userId, id);
  await docClient.send(
    new DeleteCommand({ TableName: TABLE_NAME, Key: { PK: existing.PK, SK: existing.SK } })
  );
}

// ─── Categorías guardadas (personalizadas o predeterminadas editadas) ─────────

export async function listStoredCategories(userId: string): Promise<Category[]> {
  const items = await queryAll({
    TableName: TABLE_NAME,
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
    ExpressionAttributeValues: { ":pk": pk(userId), ":prefix": "CATEGORY#" },
  });
  return items.map((i) => clean<Category>(i));
}

export async function putCategory(userId: string, category: Category, mustBeNew = false) {
  await docClient.send(
    new PutCommand({
      TableName: TABLE_NAME,
      Item: { PK: pk(userId), SK: `CATEGORY#${category.id}`, ...category },
      ...(mustBeNew && { ConditionExpression: "attribute_not_exists(SK)" }),
    })
  );
}

// ─── Presupuestos ─────────────────────────────────────────────────────────────

export interface StoredBudget {
  id: string;
  userId: string;
  categoryId: string;
  limit: number;
  currency: string;
  period: "MONTHLY" | "WEEKLY" | "YEARLY";
  createdAt: string;
  updatedAt: string;
}

export async function listBudgets(userId: string): Promise<StoredBudget[]> {
  const items = await queryAll({
    TableName: TABLE_NAME,
    KeyConditionExpression: "PK = :pk AND begins_with(SK, :prefix)",
    ExpressionAttributeValues: { ":pk": pk(userId), ":prefix": "BUDGET#" },
  });
  return items.map((i) => clean<StoredBudget>(i));
}

export async function getBudget(userId: string, categoryId: string): Promise<StoredBudget | null> {
  const result = await docClient.send(
    new GetCommand({ TableName: TABLE_NAME, Key: { PK: pk(userId), SK: `BUDGET#${categoryId}` } })
  );
  return result.Item ? clean<StoredBudget>(result.Item) : null;
}

export async function putBudget(userId: string, budget: StoredBudget, mustBeNew = false) {
  try {
    await docClient.send(
      new PutCommand({
        TableName: TABLE_NAME,
        Item: { PK: pk(userId), SK: `BUDGET#${budget.categoryId}`, ...budget },
        ...(mustBeNew && { ConditionExpression: "attribute_not_exists(SK)" }),
      })
    );
  } catch (err) {
    if ((err as Error).name === "ConditionalCheckFailedException") {
      throw new HttpError(409, "Ya existe un presupuesto para esa categoría. Edítalo en lugar de crear otro.");
    }
    throw err;
  }
}

export async function deleteBudget(userId: string, categoryId: string): Promise<void> {
  try {
    await docClient.send(
      new DeleteCommand({
        TableName: TABLE_NAME,
        Key: { PK: pk(userId), SK: `BUDGET#${categoryId}` },
        ConditionExpression: "attribute_exists(SK)",
      })
    );
  } catch (err) {
    if ((err as Error).name === "ConditionalCheckFailedException") {
      throw new HttpError(404, "Presupuesto no encontrado");
    }
    throw err;
  }
}
