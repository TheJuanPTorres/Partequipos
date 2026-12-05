/**
 * Cruce de la migración en el DOMINIO PUBLICADO (informe de pruebas, §2.8): cada dirección del
 * sitio de WordPress (`docs/url-map.csv`) responde en el sitio nuevo con su página o con una
 * redirección cuyo destino responde 200.
 *
 *   npx tsx scripts/qa/cruce-publicado.ts "salida=<carpeta>"
 *
 * Solo GET anónimos a páginas públicas: sin sesión, sin secreto, sin `/admin` ni `/api`, sin base
 * de datos. De una en una y, como mucho, 2 peticiones por segundo. No guarda el HTML.
 * La carpeta de salida va FUERA del repositorio.
 */
import fs from "node:fs";
import path from "node:path";

import { DOMINIO_PUBLICADO } from "../../src/lib/qa/humo";

const fallar = (m: string): never => {
  const e = new Error(`[cruce] ✗ ${m}`);
  e.stack = e.message;
  throw e;
};

const origen = new URL(
  DOMINIO_PUBLICADO.startsWith("http") ? DOMINIO_PUBLICADO : `https://${DOMINIO_PUBLICADO}`,
).origin;
const salida = process.argv
  .slice(2)
  .find((a) => a.startsWith("salida="))
  ?.slice("salida=".length);
if (!salida) fallar('indica la carpeta: "salida=<ruta>"');
const raiz = path.resolve(import.meta.dirname, "../..");
const comparable = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
if (comparable(path.resolve(salida!)).startsWith(comparable(raiz)))
  fallar("la carpeta de salida va fuera del repositorio");

/** CSV con comillas: devuelve las filas como listas de campos. */
function leerCsv(texto: string): string[][] {
  const filas: string[][] = [];
  let fila: string[] = [];
  let campo = "";
  let dentro = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (dentro) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (c === '"') dentro = false;
      else campo += c;
    } else if (c === '"') dentro = true;
    else if (c === ",") {
      fila.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && texto[i + 1] === "\n") i++;
      fila.push(campo);
      campo = "";
      if (fila.some((x) => x !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  if (campo !== "" || fila.length) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas;
}

/** Ruta comparable: sin dominio, sin query ni ancla, sin barra final (la raíz queda «/»). */
function clave(ruta: string): string {
  let r = ruta;
  try {
    if (/^https?:/i.test(r)) r = new URL(r).pathname;
  } catch {
    /* se deja como venía */
  }
  r = (r.split("#")[0] ?? "").split("?")[0] ?? "";
  try {
    r = decodeURI(r);
  } catch {
    /* se deja como venía */
  }
  if (r.length > 1 && r.endsWith("/")) r = r.slice(0, -1);
  return r || "/";
}
const conBarra = (r: string) => (r.endsWith("/") ? r : `${r}/`);
const prohibida = (ruta: string) => /^\/(admin|api)(\/|$)/.test(ruta);

const [cabecera = [], ...filas] = leerCsv(
  fs.readFileSync(path.join(raiz, "docs", "url-map.csv"), "utf8"),
);
const iUrl = cabecera.indexOf("url");
const iSeccion = cabecera.indexOf("seccion");
if (iUrl < 0 || iSeccion < 0) fallar("docs/url-map.csv no tiene las columnas «url» y «seccion»");
const direcciones = filas
  .map((f) => ({ ruta: clave(f[iUrl] ?? ""), seccion: f[iSeccion] || "?" }))
  .filter((d) => !prohibida(d.ruta));

const ESPERA_MS = 550;
let ultima = 0;
type Respuesta = { estado: number; hacia: string | null };
const memoria = new Map<string, Respuesta>();
/** Pide una ruta (una vez por ruta), espaciada, con un reintento ante 5xx o red caída. */
async function pedir(ruta: string): Promise<Respuesta> {
  const ya = memoria.get(ruta);
  if (ya) return ya;
  if (prohibida(ruta)) return { estado: -1, hacia: null };
  let r: Respuesta = { estado: 0, hacia: null };
  for (let intento = 0; intento < 2; intento++) {
    const falta = ultima + ESPERA_MS - Date.now();
    if (falta > 0) await new Promise((ok) => setTimeout(ok, falta));
    ultima = Date.now();
    try {
      const res = await fetch(origen + encodeURI(ruta), {
        redirect: "manual",
        signal: AbortSignal.timeout(45000),
      });
      await res.body?.cancel();
      r = { estado: res.status, hacia: res.headers.get("location") };
      if (res.status < 500) break;
    } catch {
      r = { estado: 0, hacia: null };
    }
  }
  memoria.set(ruta, r);
  return r;
}

/** Sigue hasta 4 saltos DENTRO del dominio. */
async function seguir(ruta: string): Promise<{ estado: number; saltos: string[]; fuera?: string }> {
  const saltos: string[] = [];
  let actual = ruta;
  for (let i = 0; i < 5; i++) {
    const r = await pedir(actual);
    if (r.estado < 300 || r.estado >= 400 || !r.hacia) return { estado: r.estado, saltos };
    const destino = new URL(r.hacia, origen + actual);
    if (destino.origin !== origen) return { estado: r.estado, saltos, fuera: destino.host };
    actual = decodeURI(destino.pathname) + destino.search;
    saltos.push(actual);
  }
  return { estado: 310, saltos };
}

type Veredicto =
  "pagina" | "redireccion" | "redireccion-fuera" | "destino-roto" | "sin-nada" | "error";
type Resultado = { ruta: string; seccion: string; veredicto: Veredicto; detalle: string };
const resultados: Resultado[] = [];
for (const d of direcciones) {
  const r = await seguir(conBarra(d.ruta));
  // El salto de la barra final no cuenta: es la misma dirección.
  const saltos = r.saltos.filter((s) => clave(s) !== d.ruta);
  const fin = saltos.length ? clave(saltos.at(-1) ?? "") : "";
  let veredicto: Veredicto;
  let detalle = fin;
  if (r.fuera) {
    veredicto = "redireccion-fuera";
    detalle = r.fuera;
  } else if (r.estado === 200) veredicto = saltos.length ? "redireccion" : "pagina";
  else if (saltos.length) {
    veredicto = "destino-roto";
    detalle = `${fin} → ${r.estado}`;
  } else if (r.estado === 404 || r.estado === 410) {
    veredicto = "sin-nada";
    detalle = String(r.estado);
  } else {
    veredicto = "error";
    detalle = `HTTP ${r.estado}`;
  }
  resultados.push({ ...d, veredicto, detalle });
  if (resultados.length % 50 === 0)
    process.stdout.write(`[cruce] ${resultados.length} de ${direcciones.length}\n`);
}
resultados.sort((a, b) => a.ruta.localeCompare(b.ruta));

const VEREDICTOS: Veredicto[] = [
  "pagina",
  "redireccion",
  "redireccion-fuera",
  "destino-roto",
  "sin-nada",
  "error",
];
const secciones = [...new Set(resultados.map((r) => r.seccion))].sort();
const cuenta = (s: string | null, v: Veredicto) =>
  resultados.filter((r) => (s === null || r.seccion === s) && r.veredicto === v).length;
const lineas = [
  `# Cruce de la migración — ${origen}`,
  "",
  `Direcciones de \`docs/url-map.csv\`: ${resultados.length}. Peticiones hechas: ${memoria.size}.`,
  "",
  `| Sección | Total | ${VEREDICTOS.join(" | ")} |`,
  `| --- | --- | ${VEREDICTOS.map(() => "---").join(" | ")} |`,
  ...secciones.map(
    (s) =>
      `| ${s} | ${resultados.filter((r) => r.seccion === s).length} | ${VEREDICTOS.map((v) => cuenta(s, v)).join(" | ")} |`,
  ),
  `| **Total** | ${resultados.length} | ${VEREDICTOS.map((v) => cuenta(null, v)).join(" | ")} |`,
  "",
  "## Para revisar",
  "",
  ...resultados
    .filter((r) => !["pagina", "redireccion"].includes(r.veredicto))
    .map((r) => `- \`${r.ruta}\` (${r.seccion}): ${r.veredicto} ${r.detalle}`),
  "",
];
fs.mkdirSync(salida!, { recursive: true });
fs.writeFileSync(path.join(salida!, "cruce-publicado.md"), lineas.join("\n"));
fs.writeFileSync(path.join(salida!, "cruce-publicado.json"), JSON.stringify(resultados, null, 2));
process.stdout.write(lineas.slice(2, 6 + secciones.length + 1).join("\n") + "\n");
const malas = resultados.filter((r) =>
  ["destino-roto", "sin-nada", "error"].includes(r.veredicto),
).length;
process.stdout.write(
  `[cruce] ${malas === 0 ? "✓" : "✗"} ${malas} direcciones para revisar. Detalle en ${salida}\n`,
);
if (malas > 0) process.exitCode = 1;
