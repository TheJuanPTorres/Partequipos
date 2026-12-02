/**
 * Cruce de la migración (informe de pruebas, §2.8): cada dirección del sitio de WordPress
 * (`docs/url-map.csv`, medida por rastreo) tiene en el sitio nuevo una PÁGINA o una REDIRECCIÓN.
 *
 *   npm run preview:ejecutar -- npx tsx scripts/qa/cruce-migracion.ts <preview> "salida=<carpeta>"
 *
 * SOLO LEE, y solo en un preview:
 *  - pide cada dirección al preview, sin seguir redirecciones y sin guardar el HTML;
 *  - lee `desde` y `hacia` de la tabla `redirects` de la base del preview (`pg`, un SELECT).
 *
 * Por qué hace falta la tabla: en un preview el proxy no puede cargar el mapa de redirecciones
 * (la protección del despliegue se lo impide), así que las de la base no se aplican y esas
 * direcciones responden 404. Aquí se comprueba que la redirección EXISTE y que su destino
 * responde 200 en el preview; que se APLICA solo se puede ver en el dominio publicado.
 *
 * Límite: las redirecciones que el proxy genera al vuelo (marcas ocultas de maquinaria nueva) no
 * están en la tabla; aquí salen como «sin página ni redirección» y se revisan a mano.
 *
 * La carpeta de salida va FUERA del repositorio.
 */
import fs from "node:fs";
import path from "node:path";

import { Client } from "pg";

import { puedeTocarHeroDePrueba } from "../../src/lib/portada/heroPrueba";
import { fetchAlPreview, origenDePreview } from "../../src/lib/preview/derivacion.mjs";

const fallar = (m: string): never => {
  const e = new Error(`[cruce] ✗ ${m}`);
  e.stack = e.message;
  throw e;
};

const args = process.argv.slice(2);
const origen = origenDePreview(args.find((a) => a.startsWith("https://")) ?? "");
const salida = args.find((a) => a.startsWith("salida="))?.slice("salida=".length);
if (!origen) fallar("indica la URL de un preview del proyecto");
if (!salida) fallar('indica la carpeta: "salida=<ruta>"');
const raiz = path.resolve(import.meta.dirname, "../..");
const comparable = (p: string) => (process.platform === "win32" ? p.toLowerCase() : p);
if (comparable(path.resolve(salida!)).startsWith(comparable(raiz)))
  fallar("la carpeta de salida va fuera del repositorio");
const guarda = puedeTocarHeroDePrueba(process.env.DATABASE_URI, process.env.BLOB_READ_WRITE_TOKEN);
if (!guarda.permitido) fallar(`NO se hace nada: ${guarda.motivo}`);
const secreto = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
if (!secreto) fallar("falta el secreto de derivación en el entorno del preview");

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

const [cabecera = [], ...filas] = leerCsv(
  fs.readFileSync(path.join(raiz, "docs", "url-map.csv"), "utf8"),
);
const iUrl = cabecera.indexOf("url");
const iSeccion = cabecera.indexOf("seccion");
if (iUrl < 0 || iSeccion < 0) fallar("docs/url-map.csv no tiene las columnas «url» y «seccion»");
const direcciones = filas.map((f) => ({ ruta: clave(f[iUrl] ?? ""), seccion: f[iSeccion] || "?" }));

const cliente = new Client({
  connectionString: process.env.DATABASE_URI,
  connectionTimeoutMillis: 20000,
});
await cliente.connect();
const { rows } = await cliente.query<{ desde: string; hacia: string }>(
  "SELECT desde, hacia FROM redirects",
);
await cliente.end();
const redirecciones = new Map(rows.map((r) => [clave(r.desde), r.hacia]));

type Respuesta = { estado: number; hacia: string | null };
const memoria = new Map<string, Promise<Respuesta>>();
/** Pide una ruta al preview (una vez por ruta), con dos reintentos ante 5xx o red caída. */
function pedir(ruta: string): Promise<Respuesta> {
  const ya = memoria.get(ruta);
  if (ya) return ya;
  const p = (async (): Promise<Respuesta> => {
    for (let intento = 0; ; intento++) {
      try {
        const r = await fetchAlPreview(origen + encodeURI(ruta), origen!, secreto, {
          signal: AbortSignal.timeout(45000),
        });
        await r.body?.cancel();
        if (r.status < 500 || intento >= 2)
          return { estado: r.status, hacia: r.headers.get("location") };
      } catch {
        if (intento >= 2) return { estado: 0, hacia: null };
      }
      await new Promise((ok) => setTimeout(ok, 1500 * (intento + 1)));
    }
  })();
  memoria.set(ruta, p);
  return p;
}

/** Sigue hasta 4 saltos DENTRO del preview. Devuelve el estado final y por dónde pasó. */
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
  | "pagina"
  | "redireccion-codigo"
  | "redireccion-base"
  | "redireccion-base-destino-roto"
  | "redireccion-fuera"
  | "sin-nada"
  | "error";
type Resultado = {
  ruta: string;
  seccion: string;
  veredicto: Veredicto;
  detalle: string;
};

async function cruzar(d: { ruta: string; seccion: string }): Promise<Resultado> {
  const base = { ruta: d.ruta, seccion: d.seccion };
  const r = await seguir(conBarra(d.ruta));
  // El salto de la barra final no cuenta como redirección: es la misma dirección.
  const saltos = r.saltos.filter((s) => clave(s) !== d.ruta);
  if (r.fuera) return { ...base, veredicto: "redireccion-fuera", detalle: r.fuera };
  if (r.estado === 200 && saltos.length === 0) return { ...base, veredicto: "pagina", detalle: "" };
  if (r.estado === 200)
    return { ...base, veredicto: "redireccion-codigo", detalle: clave(saltos.at(-1) ?? "") };
  if (r.estado === 404 || r.estado === 410) {
    const hacia = redirecciones.get(d.ruta);
    if (hacia === undefined) return { ...base, veredicto: "sin-nada", detalle: String(r.estado) };
    if (/^https?:/i.test(hacia) && new URL(hacia).origin !== origen)
      return { ...base, veredicto: "redireccion-fuera", detalle: new URL(hacia).host };
    const fin = await seguir(conBarra(clave(hacia)));
    return fin.estado === 200
      ? { ...base, veredicto: "redireccion-base", detalle: clave(hacia) }
      : {
          ...base,
          veredicto: "redireccion-base-destino-roto",
          detalle: `${clave(hacia)} → ${fin.estado}`,
        };
  }
  return { ...base, veredicto: "error", detalle: `HTTP ${r.estado}` };
}

const resultados: Resultado[] = [];
let siguiente = 0;
async function obrero() {
  while (siguiente < direcciones.length) {
    const d = direcciones[siguiente++];
    if (!d) break;
    resultados.push(await cruzar(d));
    if (resultados.length % 50 === 0)
      process.stdout.write(`[cruce] ${resultados.length} de ${direcciones.length}\n`);
  }
}
await Promise.all([obrero(), obrero(), obrero(), obrero()]);
resultados.sort((a, b) => a.ruta.localeCompare(b.ruta));

const VEREDICTOS: Veredicto[] = [
  "pagina",
  "redireccion-codigo",
  "redireccion-base",
  "redireccion-fuera",
  "redireccion-base-destino-roto",
  "sin-nada",
  "error",
];
const secciones = [...new Set(resultados.map((r) => r.seccion))].sort();
const cuenta = (s: string | null, v: Veredicto) =>
  resultados.filter((r) => (s === null || r.seccion === s) && r.veredicto === v).length;

const lineas = [
  `# Cruce de la migración — ${origen}`,
  "",
  `Direcciones de \`docs/url-map.csv\`: ${resultados.length}. Redirecciones en la base del preview: ${redirecciones.size}.`,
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
    .filter((r) => !["pagina", "redireccion-codigo", "redireccion-base"].includes(r.veredicto))
    .map((r) => `- \`${r.ruta}\` (${r.seccion}): ${r.veredicto} ${r.detalle}`),
  "",
];
fs.mkdirSync(salida!, { recursive: true });
fs.writeFileSync(path.join(salida!, "cruce-migracion.md"), lineas.join("\n"));
fs.writeFileSync(path.join(salida!, "cruce-migracion.json"), JSON.stringify(resultados, null, 2));
process.stdout.write(lineas.slice(2, 6 + secciones.length + 1).join("\n") + "\n");
const malas = resultados.filter((r) =>
  ["redireccion-base-destino-roto", "sin-nada", "error"].includes(r.veredicto),
).length;
process.stdout.write(
  `[cruce] ${malas === 0 ? "✓" : "✗"} ${malas} direcciones para revisar. Detalle en ${salida}\n`,
);
if (malas > 0) process.exitCode = 1;
