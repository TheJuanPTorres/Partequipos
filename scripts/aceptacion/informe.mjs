/**
 * INFORME DE LA SUITE DE ACEPTACIÓN (tanda 27, t7): convierte los resultados de
 * `npm run aceptacion` en un informe de Allure Report 3 y escribe un resumen en texto para el
 * documento de pruebas.
 *
 *   npm run aceptacion:informe
 *
 * - Lee `Desktop\partequipos-cierre\entregables\allure-results\` (o `ACEPTACION_SALIDA`) y escribe
 *   en `…\entregables\allure\`. Todo FUERA del repositorio.
 * - Allure 3 (`allure` 3.33.0, Apache-2.0) va por `npx`, sin entrar en `package.json`; es Node, no
 *   necesita Java.
 * - El resumen (`resumen.md`, junto al informe) cuenta el ÚLTIMO resultado de cada flujo: repetir
 *   un flujo no lo cuenta dos veces.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { resumenDe } from "../../src/lib/qa/allureResultados.mjs";

const entregables = path.join(os.homedir(), "Desktop", "partequipos-cierre", "entregables");
const resultados = process.env.ACEPTACION_SALIDA || path.join(entregables, "allure-results");
const informe = path.join(entregables, "allure");

if (!fs.existsSync(resultados)) {
  console.error(`✗ No hay resultados en ${resultados}: ejecuta antes \`npm run aceptacion\`.`);
  process.exit(1);
}

// El último resultado de cada flujo (por su `historyId`).
const ultimos = new Map();
for (const fichero of fs.readdirSync(resultados).filter((f) => f.endsWith("-result.json"))) {
  const r = JSON.parse(fs.readFileSync(path.join(resultados, fichero), "utf8"));
  const anterior = ultimos.get(r.historyId);
  if (!anterior || r.stop > anterior.stop) ultimos.set(r.historyId, r);
}
const flujos = [...ultimos.values()].sort((a, b) => a.name.localeCompare(b.name, "es"));
if (flujos.length === 0) {
  console.error(`✗ ${resultados} no tiene ningún resultado.`);
  process.exit(1);
}

// En Windows `npx` es un `.cmd` y hace falta el intérprete, que parte los argumentos por los
// espacios: las rutas (la carpeta del usuario puede llevarlos) van entre comillas.
const conShell = process.platform === "win32";
const arg = (texto) => (conShell && /\s/.test(texto) ? `"${texto}"` : texto);
const generado = spawnSync(
  "npx",
  [
    "-y",
    "allure@3.33.0",
    "generate",
    arg(resultados),
    "--output",
    arg(informe),
    "--clean",
    "--name",
    arg("Suite de aceptación de Partequipos"),
  ],
  { stdio: "inherit", shell: conShell },
);
if (generado.status !== 0) {
  console.error("✗ Allure no pudo generar el informe.");
  process.exit(generado.status ?? 1);
}

const ESTADOS = { passed: "Pasa", failed: "Falla", broken: "Roto", skipped: "No probado" };
const cuenta = resumenDe(flujos);
const param = (r, nombre) => r.parameters?.find((p) => p.name === nombre)?.value ?? "";
const fecha = (ms) => new Date(ms).toISOString().slice(0, 16).replace("T", " ");
const lineas = [
  "# Suite de aceptación: resumen",
  "",
  `${cuenta.total} flujos: ${cuenta.passed} pasan, ${cuenta.failed} fallan, ${cuenta.broken} rotos y ` +
    `${cuenta.skipped} no probados.`,
  "",
  "| Flujo | Resultado | Cuándo (UTC) | Preview | Commit | Detalle |",
  "| --- | --- | --- | --- | --- | --- |",
  ...flujos.map(
    (r) =>
      `| ${r.name} | ${ESTADOS[r.status] ?? r.status} | ${fecha(r.stop)} | ${param(r, "preview")} | ` +
      `${param(r, "commit")} | ${(r.statusDetails?.message ?? "").split("\n")[0].replace(/\|/g, "/").slice(0, 160)} |`,
  ),
  "",
];
fs.writeFileSync(path.join(informe, "resumen.md"), lineas.join("\n"));
process.stdout.write(`\nInforme: ${informe}\nResumen: ${path.join(informe, "resumen.md")}\n`);
process.exitCode = cuenta.codigo;
