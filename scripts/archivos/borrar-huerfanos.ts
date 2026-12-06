/**
 * BORRADO DE ARCHIVOS HUÉRFANOS (saneamiento antes de R2, punto 1). Lo ejecuta JP con
 * `runbook-archivos-huerfanos-borrado.ps1`; en el preview, con `npm run preview:ejecutar -- npx tsx …`.
 *
 *   SIMULAR <informe-documentos.csv> <informe-ficheros.csv> <carpeta-plan> [agentes=<id>,<id>]
 *       Solo lee (BEGIN READ ONLY y `list`). Repite el análisis de huérfanos y, de lo que el informe
 *       aprobado dio por «seguro», decide qué se borra según su ORIGEN (decisión de JP):
 *       - se BORRA lo de la importación de WordPress o de pruebas: guardado por un script (sin
 *         sesión) o por una cuenta de agente (`agentes=`, los ids los da dirección);
 *       - se CONSERVA lo que una persona subió a mano desde el panel, y lo de origen desconocido;
 *       - los «dudosos» del informe no se tocan (lista de revisión).
 *       Los ficheros sueltos (sin documento) se borran si hoy siguen sin documento y son seguros.
 *       Escribe `plan-huerfanos.json` (lo usa APLICAR) y `plan-huerfanos.csv` (para leerlo).
 *   APLICAR <plan-huerfanos.json> <carpeta-de-copias>
 *       En UNA transacción: repite el análisis (lo que ya no esté sin uso, no se borra), DESCARGA una
 *       copia de cada fichero y de cada fila (con las de sus tablas hijas) en
 *       <carpeta-de-copias>/copia-huerfanos-AAAAMMDD-HHMM/, con manifiesto (ruta, tamaño, sha256 e
 *       id), comprueba la copia releyéndola del disco y, solo si está completa, borra las filas y
 *       confirma. Después borra los ficheros del Blob y comprueba que ya no están. Si la copia no
 *       está completa, PARA sin borrar nada.
 *   DESHACER <carpeta-de-la-copia> [solo=media:88,1870,…] [APLICAR]
 *       SIN la palabra APLICAR solo lee: enseña, por documento, si se restauraría, con cada fichero
 *       (ruta, tamaño, sha256 de la copia y si hoy falta o ya está). CON APLICAR vuelve a subir los
 *       ficheros que falten (mismo nombre) y a insertar las filas que falten (mismo id), comprobando
 *       antes el sha256 de la copia. `solo=` restaura solo esos documentos (con sus ficheros; ningún
 *       suelto); un id que no esté en la copia, PARA. Lo que ya exista no se toca: una fila con ese id
 *       se deja, y si en la ruta de un fichero hay otro distinto, ese documento no se restaura.
 *
 * Orden para no dejar referencias: al borrar, primero las filas (nada vuelve a apuntar al fichero)
 * y después los ficheros; al deshacer, primero los ficheros y después las filas.
 *
 * Guardas: la base y el almacén tienen que ser los del plan; para escribir, el almacén tiene que ser
 * el esperado (`exigirAlmacen`, CLAUDE.md §10.37; fuera del preview, `ALMACEN_BLOB_ESPERADO`). Solo
 * imprime el host de la base y el id del almacén, nunca la cadena ni el token.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

import { del, list, put } from "@vercel/blob";

import { ALMACEN_PREVIEW, almacenDeToken } from "../../src/lib/blob/almacen";
import { rutaNormal } from "../../src/lib/blob/huerfanos";
import { partesDeConexion } from "../../src/lib/db/conexion";
import {
  aCsv,
  leerCsv,
  leerSeleccion,
  mb,
  origenDe,
  type Accion,
} from "../../src/lib/panel/archivos/huerfanos";
import { exigirAlmacen } from "../blob/exigirAlmacen";
import {
  analizarHuerfanos,
  COLUMNAS_PADRE,
  NOMBRE_SEGURO,
  type Cliente,
} from "./analisis-huerfanos";

type DocPlan = {
  tabla: string;
  id: number;
  fichero: string;
  rutas: string[];
  bytes: number;
  creado: string;
  origen: string;
  accion: Accion | "revisar";
  motivo: string;
};
type FicPlan = {
  ruta: string;
  bytes: number;
  url: string;
  accion: Accion | "revisar";
  motivo: string;
};
type Plan = {
  version: 1;
  host: string;
  almacen: string;
  creado: string;
  agentes: number[];
  documentos: DocPlan[];
  ficheros: FicPlan[];
};
type CopiaFichero = {
  ruta: string;
  archivo: string;
  bytes: number;
  sha256: string;
  tipo: string;
  documento: string | null;
};
type CopiaDocumento = { tabla: string; id: number; filas: { tabla: string; fila: unknown }[] };
type Manifiesto = {
  version: 1;
  host: string;
  almacen: string;
  creado: string;
  ficheros: CopiaFichero[];
  documentos: CopiaDocumento[];
};

const [modoTxt, ...args] = process.argv.slice(2);
const modo = (modoTxt ?? "").toUpperCase();
const USO =
  "Uso: borrar-huerfanos.ts SIMULAR <informe-documentos.csv> <informe-ficheros.csv> <carpeta-plan> [agentes=1,2]\n" +
  "                         APLICAR <plan-huerfanos.json> <carpeta-de-copias>\n" +
  "                         DESHACER <carpeta-de-la-copia> [solo=media:88,1870,…] [APLICAR]";
if (!["SIMULAR", "APLICAR", "DESHACER"].includes(modo)) throw new Error(USO);
// DESHACER: `solo=` elige documentos; sin la palabra APLICAR, solo enseña qué haría.
const extras = modo === "DESHACER" ? args.slice(1) : [];
const soloTxt = extras.find((a) => a.startsWith("solo="))?.slice("solo=".length);
const aplicarDeshacer = extras.includes("APLICAR");
const raros = extras.filter((a) => !a.startsWith("solo=") && a !== "APLICAR");
if (raros.length) throw new Error(`Argumentos no válidos: ${raros.join(" ")}\n${USO}`);
const escribe = modo === "APLICAR" || aplicarDeshacer;

const uri = process.env.DATABASE_URI;
const host = partesDeConexion(uri)?.host;
if (!uri || !host) throw new Error("DATABASE_URI falta o no es una URL válida (no se imprime).");
const token = process.env.BLOB_READ_WRITE_TOKEN ?? "";
const almacen = almacenDeToken(token);
if (!almacen) throw new Error("Falta BLOB_READ_WRITE_TOKEN (o no es un token de Blob).");
console.log(`Base: ${host} · almacén: ${almacen} · modo ${modo}`);
if (escribe) exigirAlmacen("[borrado]");

/*
 * MODO DE PRUEBA, SOLO EN EL PREVIEW (`HUERFANOS_PRUEBA=1`): las filas QA- recién creadas saldrían
 * «dudosas» (recientes, y el almacén del preview es compartido con development), así que no se podría
 * probar el borrado. Con el modo de prueba el análisis mira como si fuera dentro de 60 días y no
 * marca el almacén compartido. Lo que se borra sigue limitado a lo que liste el informe de entrada.
 */
const prueba = process.env.HUERFANOS_PRUEBA === "1";
if (prueba && almacen !== ALMACEN_PREVIEW)
  throw new Error("HUERFANOS_PRUEBA solo vale en el preview.");
if (prueba) console.log("MODO DE PRUEBA (preview): fecha del análisis +60 días.");
const real = new Date();
const ahora = prueba ? new Date(real.getTime() + 60 * 86_400_000) : real;
const sello = real.toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");
const opciones = { token, almacen, ahora, ignorarCompartido: prueba };
const sha256 = (b: Buffer) => crypto.createHash("sha256").update(b).digest("hex");
const clave = (tabla: string, id: number) => `${tabla}:${id}`;

const pg = createRequire(import.meta.url)("pg") as { Client: new (o: object) => Cliente };
const c = new pg.Client({ connectionString: uri });
await c.connect();

/** Tablas hijas de una tabla de archivos (relaciones múltiples, listas): se copian con su fila. */
function hijasDe(tabla: string, claves: { tabla: string; columna: string; destino: string }[]) {
  return claves.filter(
    (k) =>
      k.destino === tabla &&
      COLUMNAS_PADRE.has(k.columna) &&
      NOMBRE_SEGURO.test(k.tabla) &&
      NOMBRE_SEGURO.test(k.columna),
  );
}

/** Todos los ficheros del almacén (ruta → tamaño), para comprobar. */
async function rutasDelAlmacen(): Promise<Map<string, number>> {
  const m = new Map<string, number>();
  let cursor: string | undefined;
  do {
    const p = await list({ token, cursor, limit: 1000 });
    for (const b of p.blobs) m.set(rutaNormal(b.pathname), b.size);
    cursor = p.hasMore ? p.cursor : undefined;
  } while (cursor);
  return m;
}

try {
  if (modo === "SIMULAR") {
    const [csvDocs, csvFics, carpeta, agentesTxt] = args;
    if (!csvDocs || !csvFics || !carpeta) throw new Error(USO);
    if (!fs.existsSync(carpeta)) throw new Error(`No existe la carpeta ${carpeta}`);
    const agentes = new Set(
      (agentesTxt?.replace(/^agentes=/, "") ?? "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
        .map(Number),
    );
    if ([...agentes].some((n) => !Number.isInteger(n)))
      throw new Error("agentes= lleva ids numéricos.");
    const informeDocs = leerCsv(fs.readFileSync(csvDocs, "utf8"));
    const informeFics = leerCsv(fs.readFileSync(csvFics, "utf8"));

    await c.query("BEGIN READ ONLY");
    const a = await analizarHuerfanos(c, opciones);
    // Quién creó cada documento según el registro de actividad (existe desde el 2026-11-28).
    const creadores = new Map<string, number>();
    const hayRegistro = (await c.query(`SELECT to_regclass('registro_actividad') IS NOT NULL AS x`))
      .rows[0]?.x;
    if (hayRegistro) {
      for (const f of (
        await c.query(
          `SELECT coleccion, documento_id, usuario_id FROM registro_actividad
            WHERE accion = 'crear' AND usuario_id IS NOT NULL ORDER BY created_at`,
        )
      ).rows) {
        const k = `${String(f.coleccion).replace(/-/g, "_")}:${String(f.documento_id)}`;
        if (!creadores.has(k)) creadores.set(k, Number(f.usuario_id));
      }
    }
    const cuentas = new Map(
      (await c.query(`SELECT id, email, rol FROM users ORDER BY id`)).rows.map((f) => [
        Number(f.id),
        `${String(f.email)} (${String(f.rol)})`,
      ]),
    );
    await c.query("ROLLBACK");

    const ahoraSinUso = new Map(a.sinUso.map((d) => [clave(d.coleccion, d.id), d]));
    const documentos: DocPlan[] = informeDocs.map((r) => {
      const tabla = r.coleccion ?? "";
      const id = Number(r.id);
      const d = ahoraSinUso.get(clave(tabla, id));
      const comun = {
        tabla,
        id,
        fichero: r.fichero ?? "",
        rutas: d?.rutas ?? [],
        bytes: d?.bytes ?? Number(r.bytes ?? 0),
        creado: d?.creado.toISOString() ?? r.creado ?? "",
      };
      if (r.clasificacion !== "seguro") {
        return {
          ...comun,
          origen: "",
          accion: "revisar",
          motivo: `dudoso en el informe: ${r.motivo}`,
        };
      }
      if (!d) return { ...comun, origen: "", accion: "conservar", motivo: "hoy ya se usa" };
      if (d.clase !== "seguro") {
        return { ...comun, origen: "", accion: "conservar", motivo: `hoy es dudoso: ${d.motivo}` };
      }
      const o = origenDe({
        creador: creadores.get(clave(tabla, id)) ?? null,
        editor: d.actualizadoPor,
        creado: d.creado,
        nombre: d.fichero,
        agentes,
      });
      return { ...comun, origen: o.origen, accion: o.accion, motivo: o.motivo };
    });

    const ahoraSueltos = new Map(a.sueltos.map((f) => [f.ruta, f]));
    const ficheros: FicPlan[] = informeFics.map((r) => {
      const ruta = rutaNormal(r.ruta_en_almacen ?? "");
      const f = ahoraSueltos.get(ruta);
      if (!f) {
        return {
          ruta,
          bytes: Number(r.bytes ?? 0),
          url: "",
          accion: "conservar",
          motivo: "ya no está suelto (o ya no existe)",
        };
      }
      if (f.clase !== "seguro") {
        return {
          ruta,
          bytes: f.bytes,
          url: f.url,
          accion: "revisar",
          motivo: `dudoso hoy: ${f.motivo}`,
        };
      }
      const antes = r.clasificacion === "seguro" ? "" : ` (en el informe: ${r.motivo}; hoy ya no)`;
      return {
        ruta,
        bytes: f.bytes,
        url: f.url,
        accion: "borrar",
        motivo: `ningún documento lo usa${antes}`,
      };
    });

    const plan: Plan = {
      version: 1,
      host,
      almacen,
      creado: real.toISOString(),
      agentes: [...agentes],
      documentos,
      ficheros,
    };
    const base = path.join(carpeta, `plan-huerfanos-${sello}`);
    fs.writeFileSync(`${base}.json`, JSON.stringify(plan, null, 1));
    fs.writeFileSync(
      `${base}.csv`,
      aCsv(
        ["tipo", "accion", "motivo", "origen", "coleccion", "id", "ruta", "bytes", "creado"],
        [
          ...documentos.map((d) => [
            "documento",
            d.accion,
            d.motivo,
            d.origen,
            d.tabla,
            d.id,
            d.fichero,
            d.bytes,
            d.creado,
          ]),
          ...ficheros.map((f) => ["fichero", f.accion, f.motivo, "", "", "", f.ruta, f.bytes, ""]),
        ],
      ),
    );

    const suma = <T extends { bytes: number }>(xs: T[]) => mb(xs.reduce((s, x) => s + x.bytes, 0));
    for (const [nombre, xs] of [
      ["documentos", documentos],
      ["ficheros sueltos", ficheros],
    ] as const) {
      for (const acc of ["borrar", "conservar", "revisar"]) {
        const ys = (xs as { accion: string; bytes: number }[]).filter((x) => x.accion === acc);
        console.log(`  ${nombre}, ${acc}: ${ys.length} (${suma(ys)} MB)`);
      }
    }
    // Resumen por origen para JP; «sin cuenta» va en dos categorías aparte (con y sin marca).
    const categoria = (d: DocPlan) => {
      if (d.accion === "revisar") return "dudoso en el informe: revisión de JP (no se toca)";
      if (!d.origen)
        return `conservar · ${d.motivo.replace(/^hoy es dudoso: .*/, "hoy es dudoso")}`;
      if (d.origen.includes("(agente)")) return "borrar · subido por una cuenta de agente";
      if (d.origen.startsWith("cuenta"))
        return "conservar · subido a mano por una persona del cliente";
      if (d.origen.startsWith("script"))
        return "borrar · SIN CUENTA, con nombre de importación o de prueba";
      return "conservar · SIN CUENTA y sin marca de importación (desconocido)";
    };
    const porCategoria = new Map<string, { n: number; bytes: number }>();
    for (const d of documentos) {
      const x = porCategoria.get(categoria(d)) ?? { n: 0, bytes: 0 };
      porCategoria.set(categoria(d), { n: x.n + 1, bytes: x.bytes + d.bytes });
    }
    console.log("Documentos por origen:");
    for (const [k, x] of [...porCategoria].sort())
      console.log(`  ${String(x.n).padStart(4)}  ${mb(x.bytes).padStart(8)} MB  ${k}`);
    const porCuenta = new Map<number, number>();
    for (const d of documentos) {
      const m = /cuenta (\d+)/.exec(d.origen);
      if (m) porCuenta.set(Number(m[1]), (porCuenta.get(Number(m[1])) ?? 0) + 1);
    }
    if (porCuenta.size) {
      console.log(
        "Cuentas que subieron documentos sin uso (dirección dice cuáles son de agentes):",
      );
      for (const [id, n] of porCuenta)
        console.log(
          `  cuenta ${id}: ${cuentas.get(id) ?? "(ya no existe)"} · ${n} documento(s)${agentes.has(id) ? " · AGENTE" : ""}`,
        );
    }
    console.log(`Plan: ${base}.json y ${base}.csv`);
    console.log("SIMULAR: no se ha escrito nada en la base ni en el almacén.");
  } else if (modo === "APLICAR") {
    const [planRuta, carpetaBase] = args;
    if (!planRuta || !carpetaBase) throw new Error(USO);
    const plan = JSON.parse(fs.readFileSync(planRuta, "utf8")) as Plan;
    if (plan.version !== 1) throw new Error("Plan no válido.");
    if (plan.host !== host || plan.almacen !== almacen) {
      throw new Error("La base o el almacén no son los del plan: no se hace nada.");
    }
    if (!fs.existsSync(carpetaBase)) throw new Error(`No existe la carpeta ${carpetaBase}`);
    const carpeta = path.join(carpetaBase, `copia-huerfanos-${sello}`);
    if (fs.existsSync(carpeta))
      throw new Error(`Ya existe ${carpeta}: no se sobrescribe una copia.`);

    await c.query("BEGIN");
    // 0. Bloquear ANTES del análisis las filas candidatas: una referencia nueva con clave foránea
    //    hacia ellas (desde el panel) espera a que esta transacción termine, así que no puede
    //    colarse entre el análisis y el DELETE.
    const candidatas = new Map<string, number[]>();
    for (const d of plan.documentos.filter((x) => x.accion === "borrar")) {
      if (!NOMBRE_SEGURO.test(d.tabla)) throw new Error(`Tabla no válida: ${d.tabla}`);
      candidatas.set(d.tabla, [...(candidatas.get(d.tabla) ?? []), d.id]);
    }
    for (const [t, ids] of candidatas) {
      await c.query(`SELECT id FROM "${t}" WHERE id = ANY($1::int[]) FOR UPDATE`, [ids]);
    }
    // 1. Lo que hoy sigue siendo huérfano y seguro (el plan puede haberse quedado viejo).
    const a = await analizarHuerfanos(c, opciones);
    const sinUso = new Map(
      a.sinUso.filter((d) => d.clase === "seguro").map((d) => [clave(d.coleccion, d.id), d]),
    );
    const sueltos = new Map(a.sueltos.filter((f) => f.clase === "seguro").map((f) => [f.ruta, f]));
    const urlDe = new Map(a.ficheros.map((f) => [f.ruta, f]));
    const docs = plan.documentos.filter((d) => d.accion === "borrar");
    const fics = plan.ficheros.filter((f) => f.accion === "borrar");
    const docsHoy = docs.filter((d) => sinUso.has(clave(d.tabla, d.id)));
    const ficsHoy = fics.filter((f) => sueltos.has(f.ruta));
    for (const d of docs.filter((x) => !docsHoy.includes(x)))
      console.log(`  NO SE BORRA ${d.tabla} ${d.id}: hoy ya no está sin uso o ya no es seguro.`);
    for (const f of fics.filter((x) => !ficsHoy.includes(x)))
      console.log(`  NO SE BORRA ${f.ruta}: hoy ya no está suelto o ya no es seguro.`);
    if (!docsHoy.length && !ficsHoy.length) throw new Error("Nada que borrar.");

    // 2. Bloquear las filas y copiarlas, con las de sus tablas hijas.
    const copiaDocs: CopiaDocumento[] = [];
    for (const d of docsHoy) {
      if (!NOMBRE_SEGURO.test(d.tabla)) throw new Error(`Tabla no válida: ${d.tabla}`);
      const filas: { tabla: string; fila: unknown }[] = [];
      const propia = (
        await c.query(`SELECT row_to_json(t) AS f FROM "${d.tabla}" t WHERE id = $1 FOR UPDATE`, [
          d.id,
        ])
      ).rows;
      if (propia.length !== 1) throw new Error(`PARA: no se pudo leer ${d.tabla} ${d.id}.`);
      filas.push({ tabla: d.tabla, fila: propia[0]!.f });
      for (const h of hijasDe(d.tabla, a.claves)) {
        for (const f of (
          await c.query(
            `SELECT row_to_json(t) AS f FROM "${h.tabla}" t WHERE "${h.columna}" = $1`,
            [d.id],
          )
        ).rows)
          filas.push({ tabla: h.tabla, fila: f.f });
      }
      copiaDocs.push({ tabla: d.tabla, id: d.id, filas });
    }

    // 3. Descargar cada fichero (los de los documentos y los sueltos).
    fs.mkdirSync(path.join(carpeta, "ficheros"), { recursive: true });
    const aCopiar: { ruta: string; documento: string | null }[] = [
      ...docsHoy.flatMap((d) =>
        sinUso
          .get(clave(d.tabla, d.id))!
          .rutas.filter((r) => urlDe.has(r))
          .map((r) => ({ ruta: r, documento: clave(d.tabla, d.id) })),
      ),
      ...ficsHoy.map((f) => ({ ruta: f.ruta, documento: null })),
    ];
    const copiaFics: CopiaFichero[] = [];
    for (const [i, x] of aCopiar.entries()) {
      const enAlmacen = urlDe.get(x.ruta)!;
      const r = await fetch(enAlmacen.url, { cache: "no-store" });
      if (!r.ok)
        throw new Error(
          `PARA: no se pudo descargar ${x.ruta} (HTTP ${r.status}). No se ha borrado nada.`,
        );
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length !== enAlmacen.size) {
        throw new Error(
          `PARA: ${x.ruta} descargado con ${buf.length} bytes y en el almacén tiene ${enAlmacen.size}.`,
        );
      }
      const archivo = `ficheros/${String(i + 1).padStart(4, "0")}${path.extname(x.ruta).slice(0, 8)}`;
      fs.writeFileSync(path.join(carpeta, archivo), buf);
      copiaFics.push({
        ruta: x.ruta,
        archivo,
        bytes: buf.length,
        sha256: sha256(buf),
        tipo: r.headers.get("content-type") ?? "application/octet-stream",
        documento: x.documento,
      });
    }
    const manifiesto: Manifiesto = {
      version: 1,
      host,
      almacen,
      creado: real.toISOString(),
      ficheros: copiaFics,
      documentos: copiaDocs,
    };
    fs.writeFileSync(path.join(carpeta, "manifiesto.json"), JSON.stringify(manifiesto, null, 1));

    // 4. Comprobar la copia desde el disco. Si falta algo, PARA (ROLLBACK, nada borrado).
    const releido = JSON.parse(
      fs.readFileSync(path.join(carpeta, "manifiesto.json"), "utf8"),
    ) as Manifiesto;
    if (
      releido.ficheros.length !== aCopiar.length ||
      releido.documentos.length !== docsHoy.length
    ) {
      throw new Error(
        "PARA: la copia no tiene todos los ficheros o documentos. No se ha borrado nada.",
      );
    }
    for (const f of releido.ficheros) {
      const b = fs.readFileSync(path.join(carpeta, f.archivo));
      if (b.length !== f.bytes || sha256(b) !== f.sha256) {
        throw new Error(`PARA: la copia de ${f.ruta} no coincide. No se ha borrado nada.`);
      }
    }
    for (const [i, d] of releido.documentos.entries()) {
      if (!d.filas.some((f) => f.tabla === d.tabla))
        throw new Error(`PARA: falta la fila de ${d.tabla} ${d.id}.`);
      if (d.filas.length !== copiaDocs[i]!.filas.length)
        throw new Error(`PARA: faltan filas hijas de ${d.tabla} ${d.id} en la copia.`);
    }
    const bytesCopia = releido.ficheros.reduce((s, f) => s + f.bytes, 0);
    console.log(
      `Copia completa: ${releido.ficheros.length} ficheros (${mb(bytesCopia)} MB, sha256 comprobado) y ${releido.documentos.length} documentos en ${carpeta}`,
    );

    // 5. Borrar las filas (las hijas caen por su clave foránea) y confirmar.
    const porTabla = new Map<string, number[]>();
    for (const d of docsHoy) porTabla.set(d.tabla, [...(porTabla.get(d.tabla) ?? []), d.id]);
    let filasBorradas = 0;
    for (const [t, ids] of porTabla) {
      const r = await c.query(`DELETE FROM "${t}" WHERE id = ANY($1::int[]) RETURNING id`, [ids]);
      if (r.rows.length !== ids.length)
        throw new Error(
          `PARA: en ${t} se iban a borrar ${ids.length} filas y salieron ${r.rows.length}.`,
        );
      filasBorradas += r.rows.length;
    }
    await c.query("COMMIT");
    console.log(`Base: ${filasBorradas} documentos borrados.`);

    // 6. Borrar los ficheros del Blob y comprobar que ya no están.
    const urls = copiaFics.map((f) => urlDe.get(f.ruta)!.url);
    for (let i = 0; i < urls.length; i += 100) await del(urls.slice(i, i + 100), { token });
    const despues = await rutasDelAlmacen();
    const quedan = copiaFics.filter((f) => despues.has(f.ruta));
    fs.writeFileSync(
      path.join(carpeta, "aplicado.json"),
      JSON.stringify(
        {
          fecha: new Date().toISOString(),
          documentos: filasBorradas,
          ficheros: copiaFics.length - quedan.length,
          quedan: quedan.map((f) => f.ruta),
        },
        null,
        1,
      ),
    );
    if (quedan.length) {
      for (const f of quedan) console.log(`  SIGUE EN EL ALMACÉN: ${f.ruta}`);
      throw new Error(
        `${quedan.length} ficheros siguen en el almacén: repite APLICAR más tarde o revisa.`,
      );
    }
    console.log(
      `Almacén: ${copiaFics.length} ficheros borrados (${mb(bytesCopia)} MB). Copia en ${carpeta}`,
    );
    console.log("APLICAR terminado. Para deshacer: DESHACER con esa carpeta.");
  } else {
    // DESHACER <copia> [solo=media:88,1870,…] [APLICAR]. Sin APLICAR, SOLO LEE y enseña qué haría.
    const [carpeta] = args;
    if (!carpeta) throw new Error(USO);
    const m = JSON.parse(
      fs.readFileSync(path.join(carpeta, "manifiesto.json"), "utf8"),
    ) as Manifiesto;
    if (m.version !== 1) throw new Error("Manifiesto no válido.");
    if (m.host !== host || m.almacen !== almacen) {
      throw new Error("La base o el almacén no son los de la copia: no se hace nada.");
    }
    // Qué se restaura: todo, o solo los documentos de `solo=` (con sus ficheros; ningún suelto).
    const seleccion = soloTxt ? leerSeleccion(soloTxt) : null;
    if (seleccion) {
      const enCopia = new Set(m.documentos.map((d) => clave(d.tabla, d.id)));
      const fuera = seleccion.filter((k) => !enCopia.has(k));
      if (fuera.length) throw new Error(`PARA: no están en la copia: ${fuera.join(", ")}.`);
    }
    const elegidos = seleccion ? new Set(seleccion) : null;
    const docs = m.documentos.filter((d) => !elegidos || elegidos.has(clave(d.tabla, d.id)));
    const fics = m.ficheros.filter((f) =>
      elegidos ? f.documento !== null && elegidos.has(f.documento) : true,
    );
    for (const f of fics) {
      const b = fs.readFileSync(path.join(carpeta, f.archivo));
      if (b.length !== f.bytes || sha256(b) !== f.sha256)
        throw new Error(`PARA: la copia de ${f.ruta} está dañada.`);
    }

    // Estado de hoy. Lo que ya exista NO se toca: una fila con ese id se deja como está, y un
    // fichero con esa ruta y otro tamaño no es el nuestro (su documento no se restaura).
    const hay = await rutasDelAlmacen();
    const estadoFichero = (f: CopiaFichero) =>
      !hay.has(f.ruta) ? "falta" : hay.get(f.ruta) === f.bytes ? "ya está" : "OTRO FICHERO";
    type Paso = { d: CopiaDocumento; fs: CopiaFichero[]; accion: string };
    const pasos: Paso[] = [];
    for (const d of docs) {
      if (!NOMBRE_SEGURO.test(d.tabla)) throw new Error("Copia no válida.");
      const suyos = fics.filter((f) => f.documento === clave(d.tabla, d.id));
      const ya = (await c.query(`SELECT 1 FROM "${d.tabla}" WHERE id = $1`, [d.id])).rows.length;
      const accion = ya
        ? "ya existe: no se toca"
        : suyos.some((f) => estadoFichero(f) === "OTRO FICHERO")
          ? "NO SE RESTAURA: en su ruta hay otro fichero"
          : "se restaura";
      pasos.push({ d, fs: suyos, accion });
    }
    const sueltos = elegidos ? [] : fics.filter((f) => f.documento === null);

    console.log(`${aplicarDeshacer ? "DESHACER" : "DESHACER (SIMULAR: no escribe nada)"}:`);
    for (const p of pasos) {
      console.log(`  ${p.d.tabla} ${p.d.id}: ${p.accion}`);
      for (const f of p.fs)
        console.log(`      ${f.ruta} · ${f.bytes} B · sha256 ${f.sha256} · ${estadoFichero(f)}`);
    }
    for (const f of sueltos)
      console.log(`  suelto ${f.ruta} · ${f.bytes} B · sha256 ${f.sha256} · ${estadoFichero(f)}`);
    const restaurar = pasos.filter((p) => p.accion === "se restaura");
    const aSubir = [
      ...restaurar.flatMap((p) => p.fs),
      ...sueltos.filter((f) => estadoFichero(f) === "falta"),
    ].filter((f) => estadoFichero(f) === "falta");
    console.log(
      `Resumen: ${restaurar.length} de ${pasos.length} documentos a restaurar; ${aSubir.length} ficheros a subir (${mb(aSubir.reduce((s, f) => s + f.bytes, 0))} MB).`,
    );
    if (!aplicarDeshacer) {
      console.log("SIMULAR: no se ha escrito nada. Para restaurar, el mismo comando con APLICAR.");
    } else {
      // 1. Ficheros primero (así ninguna fila vuelve apuntando a un fichero que no está).
      for (const f of aSubir) {
        const r = await put(f.ruta, fs.readFileSync(path.join(carpeta, f.archivo)), {
          access: "public",
          token,
          contentType: f.tipo,
          addRandomSuffix: false,
          allowOverwrite: false,
        });
        if (rutaNormal(r.pathname) !== f.ruta)
          throw new Error(`PARA: ${f.ruta} se subió como ${r.pathname}.`);
      }
      // 2. Filas: cada documento con sus hijas, en una transacción.
      await c.query("BEGIN");
      let insertados = 0;
      for (const { d } of restaurar) {
        if ((await c.query(`SELECT 1 FROM "${d.tabla}" WHERE id = $1`, [d.id])).rows.length)
          continue;
        const orden = [
          ...d.filas.filter((f) => f.tabla === d.tabla),
          ...d.filas.filter((f) => f.tabla !== d.tabla),
        ];
        for (const f of orden) {
          if (!NOMBRE_SEGURO.test(f.tabla)) throw new Error("Copia no válida.");
          await c.query(
            `INSERT INTO "${f.tabla}" SELECT * FROM json_populate_record(NULL::"${f.tabla}", $1::json)`,
            [JSON.stringify(f.fila)],
          );
        }
        insertados++;
      }
      await c.query("COMMIT");
      const despues = await rutasDelAlmacen();
      const faltan = [...restaurar.flatMap((p) => p.fs), ...sueltos].filter(
        (f) => despues.get(f.ruta) !== f.bytes,
      );
      console.log(
        `DESHACER: ${aSubir.length} ficheros subidos; ${insertados} documentos devueltos.`,
      );
      if (faltan.length)
        throw new Error(`${faltan.length} ficheros no están en el almacén tras deshacer.`);
    }
  }
} catch (error) {
  await c.query("ROLLBACK").catch(() => {});
  throw error;
} finally {
  await c.end();
}
