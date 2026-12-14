// Publica el panel web en Amplify Hosting (sin GitHub: subiendo un .zip).
//
//   npm run deploy:web            (desde la raíz del repo; usa el stack voxa-dev)
//   npm run deploy:web -- --stack voxa-prod
//
// 1. Lee las salidas del despliegue de SAM: URL de la API, cliente de Cognito y la app de Amplify.
// 2. Compila la web con esos valores (Vite los deja escritos en los .js). No son secretos:
//    cualquiera los ve en el navegador; la protección es Cognito.
// 3. Empaca apps/web/dist en un .zip, lo sube y espera a que Amplify lo publique.
// Necesita sesión de AWS (aws login).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const stackFlag = args.indexOf("--stack");
const stack = stackFlag >= 0 ? args[stackFlag + 1] : "voxa-dev";
const region = "us-east-2";
const webDir = fileURLToPath(new URL("..", import.meta.url));
const aws = (...a) => JSON.parse(execFileSync("aws", [...a, "--region", region, "--output", "json"], { encoding: "utf8" }));

// 1. Salidas del despliegue
const outputs = Object.fromEntries(aws("cloudformation", "describe-stacks", "--stack-name", stack).Stacks[0].Outputs.map((o) => [o.OutputKey, o.OutputValue]));
const { ApiUrl, UserPoolClientId, WebAppId, WebUrl } = outputs;
if (!WebAppId) throw new Error(`El stack ${stack} no tiene la app de Amplify: despliega el backend primero (npm run deploy:backend).`);

// 2. Compilar con los valores del despliegue (tienen prioridad sobre el .env local)
console.log("Compilando la web…");
execFileSync("npm", ["run", "build"], {
  cwd: webDir,
  stdio: "inherit",
  env: { ...process.env, VITE_API_URL: ApiUrl, VITE_COGNITO_REGION: region, VITE_COGNITO_CLIENT_ID: UserPoolClientId },
});

// 3. Empacar y subir
const tmp = mkdtempSync(join(tmpdir(), "voxa-web-"));
const zipPath = join(tmp, "web.zip");
execFileSync("zip", ["-qr", zipPath, "."], { cwd: join(webDir, "dist") });

const deployment = aws("amplify", "create-deployment", "--app-id", WebAppId, "--branch-name", "main");
const upload = await fetch(deployment.zipUploadUrl, { method: "PUT", body: readFileSync(zipPath), headers: { "Content-Type": "application/zip" } });
rmSync(tmp, { recursive: true, force: true });
if (!upload.ok) throw new Error(`No se pudo subir el .zip: ${upload.status}`);
aws("amplify", "start-deployment", "--app-id", WebAppId, "--branch-name", "main", "--job-id", deployment.jobId);

// Esperar a que Amplify termine (suele tardar menos de un minuto)
process.stdout.write("Publicando");
for (let i = 0; i < 60; i++) {
  const status = aws("amplify", "get-job", "--app-id", WebAppId, "--branch-name", "main", "--job-id", deployment.jobId).job.summary.status;
  if (status === "SUCCEED") {
    console.log(`\nListo: ${WebUrl}`);
    process.exit(0);
  }
  if (["FAILED", "CANCELLED"].includes(status)) throw new Error(`\nAmplify terminó con estado ${status}`);
  process.stdout.write(".");
  await new Promise((r) => setTimeout(r, 5000));
}
throw new Error("\nAmplify tardó demasiado; revisa la consola de Amplify.");
