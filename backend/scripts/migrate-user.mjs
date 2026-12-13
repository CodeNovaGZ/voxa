// Copia los datos de un usuario a otro en DynamoDB (gastos, categorías y presupuestos).
// Uso: lo de antes de Cognito vivía en USER#001; con esto pasa a tu cuenta nueva.
//
//   node backend/scripts/migrate-user.mjs --to <sub-de-cognito> [--from 001] [--table Voxa-Main-dev] [--move]
//
// - <sub>: el identificador de tu cuenta. Sale en Cognito (consola > Users > tu correo > "User ID (Sub)")
//   o con: aws cognito-idp list-users --user-pool-id <id> --filter 'email = "tu@correo"'
// - Por defecto COPIA (USER#001 queda intacto, por si algo sale mal). Con --move, al final borra el original.
// - Si un registro ya existe en el destino, no lo pisa.
import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DeleteCommand, DynamoDBDocumentClient, PutCommand, QueryCommand } from "@aws-sdk/lib-dynamodb";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, all) => {
    if (arg.startsWith("--")) acc.push([arg.slice(2), all[i + 1]?.startsWith("--") || all[i + 1] === undefined ? true : all[i + 1]]);
    return acc;
  }, [])
);

const from = args.from ?? "001";
const to = args.to;
const table = args.table ?? "Voxa-Main-dev";
const region = args.region ?? process.env.AWS_REGION ?? "us-east-2";

if (!to || to === true) {
  console.error("Falta --to <sub-de-cognito>. Ejemplo: node backend/scripts/migrate-user.mjs --to 1b2c3d4e-...");
  process.exit(1);
}

const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }));

// Leer TODO lo del usuario de origen (con paginación)
const items = [];
let ExclusiveStartKey;
do {
  const page = await db.send(
    new QueryCommand({
      TableName: table,
      KeyConditionExpression: "PK = :pk",
      ExpressionAttributeValues: { ":pk": `USER#${from}` },
      ExclusiveStartKey,
    })
  );
  items.push(...(page.Items ?? []));
  ExclusiveStartKey = page.LastEvaluatedKey;
} while (ExclusiveStartKey);

console.log(`USER#${from} tiene ${items.length} registros en ${table}.`);

let copied = 0;
let skipped = 0;
for (const item of items) {
  try {
    await db.send(
      new PutCommand({
        TableName: table,
        Item: { ...item, PK: `USER#${to}`, ...(item.userId !== undefined && { userId: to }) },
        ConditionExpression: "attribute_not_exists(PK)", // no pisar lo que ya exista
      })
    );
    copied++;
  } catch (err) {
    if (err.name === "ConditionalCheckFailedException") skipped++;
    else throw err;
  }
}
console.log(`Copiados ${copied} a USER#${to}${skipped ? ` (${skipped} ya existían y se dejaron igual)` : ""}.`);

if (args.move === true) {
  for (const item of items) {
    await db.send(new DeleteCommand({ TableName: table, Key: { PK: item.PK, SK: item.SK } }));
  }
  console.log(`Borrados ${items.length} registros de USER#${from}.`);
}
