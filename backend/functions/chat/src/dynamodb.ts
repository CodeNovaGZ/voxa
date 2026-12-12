import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
} from "@aws-sdk/lib-dynamodb";
import { CreateTransaction, Transaction } from "@voxa/shared";
import { randomUUID } from "crypto";

const client = new DynamoDBClient({ region: process.env.AWS_REGION || "us-east-2" });

// DynamoDBDocumentClient es una capa de conveniencia sobre el cliente base.
// Convierte automáticamente los tipos de JavaScript a los tipos de DynamoDB
// y viceversa. Sin esto tendrías que escribir { S: "valor" } en lugar de "valor".
const docClient = DynamoDBDocumentClient.from(client);

const TABLE_NAME = process.env.TABLE_NAME || "Voxa-Main";

// ─── Guardar una transacción ──────────────────────────────────────────────────

export async function saveTransaction(
  userId: string,
  data: CreateTransaction
): Promise<Transaction> {
  const id = randomUUID();
  const now = new Date().toISOString();

  // Estructura de clave de DynamoDB:
  // PK (Partition Key): USER#001  → agrupa todo lo del usuario
  // SK (Sort Key): TRANSACTION#2024-12-11#uuid → permite ordenar por fecha
  const item = {
    PK: `USER#${userId}`,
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
      // ConditionExpression evita duplicados: solo guarda si no existe ya
      ConditionExpression: "attribute_not_exists(PK) AND attribute_not_exists(SK)",
    })
  );

  return item as Transaction;
}

// ─── Consultar transacciones ──────────────────────────────────────────────────

export async function getTransactions(
  userId: string,
  options: {
    fromDate?: string;
    toDate?: string;
    categoryId?: string;
    limit?: number;
  } = {}
): Promise<Transaction[]> {
  const { fromDate, toDate, categoryId, limit = 50 } = options;

  // QueryCommand busca por PK (todos los registros del usuario)
  // y filtra por SK (que empiece con TRANSACTION#)
  let keyCondition = "PK = :pk AND begins_with(SK, :skPrefix)";
  const expressionValues: Record<string, unknown> = {
    ":pk": `USER#${userId}`,
    ":skPrefix": "TRANSACTION#",
  };

  // Si hay rango de fechas, filtramos en el SK directamente
  if (fromDate && toDate) {
    keyCondition =
      "PK = :pk AND SK BETWEEN :from AND :to";
    expressionValues[":from"] = `TRANSACTION#${fromDate}`;
    expressionValues[":to"] = `TRANSACTION#${toDate}#zzz`; // zzz para incluir el día completo
    delete expressionValues[":skPrefix"];
  }

  const queryInput = {
    TableName: TABLE_NAME,
    KeyConditionExpression: keyCondition,
    ExpressionAttributeValues: expressionValues,
    ScanIndexForward: false, // ordenar de más reciente a más antiguo
    Limit: limit,
    // Filtro adicional por categoría (se aplica después del query)
    ...(categoryId && {
      FilterExpression: "categoryId = :categoryId",
      ExpressionAttributeValues: {
        ...expressionValues,
        ":categoryId": categoryId,
      },
    }),
  };

  const params = new QueryCommand(queryInput);

  const result = await docClient.send(params);
  return ((result.Items as Transaction[]) || []);
}

// ─── Calcular total gastado en un período ─────────────────────────────────────

export async function getTotalSpent(
  userId: string,
  fromDate: string,
  toDate: string,
  categoryId?: string
): Promise<number> {
  const transactions = await getTransactions(userId, {
    fromDate,
    toDate,
    categoryId,
  });

  return transactions
    .filter((t) => t.type === "EXPENSE")
    .reduce((sum, t) => sum + t.amount, 0);
}
