// Deja lista la cuenta de demostración: un mes anterior completo y el mes actual hasta hoy,
// con presupuestos pensados para que el panel muestre los cuatro tipos de insight:
//   - Entretenimiento: presupuesto superado
//   - Alimentación: al ritmo actual se pasará del presupuesto
//   - Entretenimiento pesa más que el mes pasado
//   - La categoría principal del mes
//
//   VOXA_DEMO_PASSWORD='...' node backend/scripts/seed-demo.mjs [--email demo@voxa.app] [--name Maicol]
//
// Es la cuenta con la que el jurado entra a verificar, así que la contraseña es FIJA: la eliges
// tú y se pasa por la variable VOXA_DEMO_PASSWORD (nunca en el código ni en el repositorio).
// Cada vez que corre: borra los datos de esa cuenta, le pone esa misma contraseña y vuelve a
// cargar los datos. Córrelo antes de entregar (y si alguien desordena la cuenta) para dejarla limpia.
// Necesita sesión de AWS (aws login) con permisos de Cognito, CloudFormation y DynamoDB.
import { execFileSync } from "node:child_process";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, arg, i, all) => {
    if (arg.startsWith("--")) acc.push([arg.slice(2), all[i + 1]]);
    return acc;
  }, [])
);
const email = (args.email ?? "demo@voxa.app").toLowerCase();
const name = args.name ?? "Maicol";
const stack = args.stack ?? "voxa-dev";
const region = args.region ?? "us-east-2";

const aws = (...a) => execFileSync("aws", [...a, "--region", region, "--output", "json"], { encoding: "utf8" });

// ─── Datos de la infraestructura (salidas del despliegue) ─────────────────────
const outputs = Object.fromEntries(
  JSON.parse(aws("cloudformation", "describe-stacks", "--stack-name", stack)).Stacks[0].Outputs.map((o) => [o.OutputKey, o.OutputValue])
);
const { ApiUrl: api, UserPoolId: poolId, UserPoolClientId: clientId } = outputs;
const table = JSON.parse(aws("cloudformation", "describe-stack-resources", "--stack-name", stack)).StackResources.find(
  (r) => r.ResourceType === "AWS::DynamoDB::Table"
).PhysicalResourceId;

// ─── Cuenta ───────────────────────────────────────────────────────────────────
// Contraseña fija elegida por ti; la regla de Cognito: 8 caracteres o más, con al menos un número
const password = process.env.VOXA_DEMO_PASSWORD;
if (!password || password.length < 8 || !/\d/.test(password)) {
  console.error("Falta VOXA_DEMO_PASSWORD (8 caracteres o más, con un número). Ejemplo:\n  VOXA_DEMO_PASSWORD='...' node backend/scripts/seed-demo.mjs");
  process.exit(1);
}

try {
  aws("cognito-idp", "admin-get-user", "--user-pool-id", poolId, "--username", email);
  aws("cognito-idp", "admin-update-user-attributes", "--user-pool-id", poolId, "--username", email, "--user-attributes", `Name=name,Value=${name}`);
} catch {
  aws(
    "cognito-idp", "admin-create-user", "--user-pool-id", poolId, "--username", email, "--message-action", "SUPPRESS",
    "--user-attributes", `Name=email,Value=${email}`, "Name=email_verified,Value=true", `Name=name,Value=${name}`
  );
}
aws("cognito-idp", "admin-set-user-password", "--user-pool-id", poolId, "--username", email, "--password", password, "--permanent");

const auth = await (
  await fetch(`https://cognito-idp.${region}.amazonaws.com/`, {
    method: "POST",
    headers: { "Content-Type": "application/x-amz-json-1.1", "X-Amz-Target": "AWSCognitoIdentityProviderService.InitiateAuth" },
    body: JSON.stringify({ ClientId: clientId, AuthFlow: "USER_PASSWORD_AUTH", AuthParameters: { USERNAME: email, PASSWORD: password } }),
  })
).json();
const idToken = auth.AuthenticationResult.IdToken;
const sub = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString()).sub;
const headers = { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` };

// ─── Empezar limpio: borrar todo lo de la cuenta ──────────────────────────────
const items = JSON.parse(
  aws("dynamodb", "query", "--table-name", table, "--key-condition-expression", "PK = :pk",
    "--expression-attribute-values", JSON.stringify({ ":pk": { S: `USER#${sub}` } }), "--projection-expression", "PK,SK")
).Items;
// En lotes de 25 (el máximo de DynamoDB): segundos en vez de un minuto borrando de a uno
console.log(`Borrando ${items.length} registros anteriores…`);
for (let i = 0; i < items.length; i += 25) {
  const requests = items.slice(i, i + 25).map((Key) => ({ DeleteRequest: { Key } }));
  let pending = { [table]: requests };
  while (Object.keys(pending).length) {
    pending = aws("dynamodb", "batch-write-item", "--request-items", JSON.stringify(pending)).UnprocessedItems ?? {};
  }
}

async function post(path, body) {
  const res = await fetch(api + path, { method: "POST", headers, body: JSON.stringify(body) });
  if (!res.ok) throw new Error(`${path} respondió ${res.status}: ${await res.text()}`);
}

// Crea las categorías por defecto (la API las crea la primera vez que se piden)
await fetch(api + "/categories", { headers });

// ─── Fechas (hora de Colombia) ────────────────────────────────────────────────
const today = new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" }); // YYYY-MM-DD
const [year, month, day] = today.split("-").map(Number);
const prev = month === 1 ? { y: year - 1, m: 12 } : { y: year, m: month - 1 };
const iso = (y, m, d) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

// [día, categoría, monto, descripción]
// Mes anterior: alimentación y servicios pesan más; entretenimiento casi nada.
const previousMonth = [
  [1, "SERVICES", 145000, "Arriendo parte servicios"], [2, "FOOD", 186000, "Mercado"], [3, "TRANSPORT", 60000, "Recarga TuLlave"],
  [5, "FOOD", 18000, "Almuerzo"], [6, "SERVICES", 89000, "Internet"], [7, "FOOD", 24000, "Panadería"],
  [9, "HEALTH", 45000, "Farmacia"], [10, "TRANSPORT", 22000, "Taxi"], [12, "FOOD", 21000, "Almuerzo"],
  [14, "SERVICES", 76000, "Energía"], [15, "FOOD", 172000, "Mercado"], [16, "SHOPPING", 89000, "Zapatos"],
  [18, "TRANSPORT", 60000, "Recarga TuLlave"], [19, "ENTERTAINMENT", 32000, "Cine"], [20, "FOOD", 19000, "Almuerzo"],
  [22, "SERVICES", 52000, "Agua"], [23, "FOOD", 35000, "Domicilio"], [25, "EDUCATION", 60000, "Curso en línea"],
  [26, "TRANSPORT", 18000, "Taxi"], [28, "FOOD", 158000, "Mercado"], [29, "SERVICES", 45000, "Plan celular"],
  [30, "SHOPPING", 42000, "Regalo cumpleaños"],
];

// Mes actual: comida a buen ritmo, entretenimiento disparado (diciembre: planes y regalos).
const currentMonth = [
  [1, "SERVICES", 89000, "Internet"], [1, "FOOD", 198000, "Mercado"], [2, "TRANSPORT", 60000, "Recarga TuLlave"],
  [3, "FOOD", 22000, "Almuerzo"], [4, "ENTERTAINMENT", 65000, "Concierto"], [5, "FOOD", 38000, "Domicilio"],
  [6, "ENTERTAINMENT", 48000, "Cine y crispetas"], [6, "SERVICES", 81000, "Energía"], [7, "FOOD", 26000, "Panadería"],
  [8, "TRANSPORT", 24000, "Taxi"], [8, "FOOD", 45000, "Domicilio"], [9, "HEALTH", 38000, "Farmacia"],
  [10, "FOOD", 21000, "Almuerzo"], [11, "ENTERTAINMENT", 72000, "Novena con amigos"], [11, "SHOPPING", 95000, "Regalo de navidad"],
  [12, "FOOD", 64000, "Restaurante"], [12, "TRANSPORT", 19000, "Taxi"], [13, "FOOD", 23000, "Almuerzo"],
];

console.log("Cargando gastos y presupuestos de muestra…");
let count = 0;
for (const [d, categoryId, amount, description] of previousMonth) {
  await post("/transactions", { categoryId, amount, description, date: iso(prev.y, prev.m, d) });
  count++;
}
for (const [d, categoryId, amount, description] of currentMonth) {
  if (d > day) continue; // nada en el futuro
  await post("/transactions", { categoryId, amount, description, date: iso(year, month, d) });
  count++;
}

// Presupuestos mensuales
for (const [categoryId, limit] of [["FOOD", 600000], ["TRANSPORT", 250000], ["ENTERTAINMENT", 150000]]) {
  await post("/budgets", { categoryId, limit });
}

const insights = await (await fetch(api + "/insights", { headers })).json();
console.log(`Cuenta de demo lista: ${count} movimientos y 3 presupuestos.`);
console.log(`Insights de hoy: ${(insights.insights ?? []).map((i) => i.title).join(" | ") || "ninguno"}`);
console.log(`\nEntra con: ${email} (contraseña: la de VOXA_DEMO_PASSWORD)`);
