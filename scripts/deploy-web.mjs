// Publica en Amplify Hosting (sin GitHub: subiendo un .zip) las dos webs de Voxa:
//   - panel: el panel web (apps/web, Vite)
//   - app:   la app móvil compilada para el navegador (apps/mobile, Expo web)
//
//   npm run deploy:web                 (las dos, stack voxa-dev)
//   npm run deploy:web -- panel        (solo una: panel o app)
//   npm run deploy:web -- --stack voxa-prod
//
// 1. Lee las salidas del despliegue de SAM: URL de la API, cliente de Cognito y las apps de Amplify.
// 2. Compila con esos valores (quedan escritos en los .js). No son secretos: cualquiera los ve
//    en el navegador; la protección es Cognito.
// 3. Empaca la carpeta compilada en un .zip, lo sube y espera a que Amplify lo publique.
// Necesita sesión de AWS (aws login).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const args = process.argv.slice(2);
const stackFlag = args.indexOf("--stack");
const stack = stackFlag >= 0 ? args[stackFlag + 1] : "voxa-dev";
const only = args.find((a) => a === "panel" || a === "app");
const region = "us-east-2";
const root = fileURLToPath(new URL("..", import.meta.url));
const aws = (...a) => JSON.parse(execFileSync("aws", [...a, "--region", region, "--output", "json"], { encoding: "utf8" }));

const outputs = Object.fromEntries(aws("cloudformation", "describe-stacks", "--stack-name", stack).Stacks[0].Outputs.map((o) => [o.OutputKey, o.OutputValue]));
const { ApiUrl, UserPoolClientId } = outputs;

const targets = {
  panel: {
    name: "Panel web",
    appId: outputs.WebAppId,
    url: outputs.WebUrl,
    dir: join(root, "apps/web"),
    build: ["npm", ["run", "build"]],
    out: join(root, "apps/web/dist"),
    env: { VITE_API_URL: ApiUrl, VITE_COGNITO_REGION: region, VITE_COGNITO_CLIENT_ID: UserPoolClientId },
  },
  app: {
    name: "App de voz (navegador)",
    appId: outputs.MobileWebAppId,
    url: outputs.MobileWebUrl,
    dir: join(root, "apps/mobile"),
    build: ["npx", ["expo", "export", "--platform", "web", "--output-dir", "dist-web", "--clear"]],
    out: join(root, "apps/mobile/dist-web"),
    env: { EXPO_PUBLIC_API_URL: ApiUrl, EXPO_PUBLIC_COGNITO_REGION: region, EXPO_PUBLIC_COGNITO_CLIENT_ID: UserPoolClientId },
  },
};

async function publish(t) {
  if (!t.appId) throw new Error(`El stack ${stack} no tiene la app de Amplify de "${t.name}": corre antes npm run deploy:backend.`);
  console.log(`\n▸ ${t.name}: compilando…`);
  // Los valores del despliegue tienen prioridad sobre el .env local
  execFileSync(t.build[0], t.build[1], { cwd: t.dir, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, ...t.env } });

  const tmp = mkdtempSync(join(tmpdir(), "voxa-web-"));
  const zipPath = join(tmp, "web.zip");
  execFileSync("zip", ["-qr", zipPath, "."], { cwd: t.out });

  const deployment = aws("amplify", "create-deployment", "--app-id", t.appId, "--branch-name", "main");
  const upload = await fetch(deployment.zipUploadUrl, { method: "PUT", body: readFileSync(zipPath), headers: { "Content-Type": "application/zip" } });
  rmSync(tmp, { recursive: true, force: true });
  if (!upload.ok) throw new Error(`No se pudo subir el .zip: ${upload.status}`);
  aws("amplify", "start-deployment", "--app-id", t.appId, "--branch-name", "main", "--job-id", deployment.jobId);

  process.stdout.write(`▸ ${t.name}: publicando`);
  for (let i = 0; i < 60; i++) {
    const status = aws("amplify", "get-job", "--app-id", t.appId, "--branch-name", "main", "--job-id", deployment.jobId).job.summary.status;
    if (status === "SUCCEED") return console.log(`\n  Listo: ${t.url}`);
    if (["FAILED", "CANCELLED"].includes(status)) throw new Error(`\nAmplify terminó con estado ${status}`);
    process.stdout.write(".");
    await new Promise((r) => setTimeout(r, 5000));
  }
  throw new Error("\nAmplify tardó demasiado; revisa la consola de Amplify.");
}

for (const key of only ? [only] : ["panel", "app"]) await publish(targets[key]);
