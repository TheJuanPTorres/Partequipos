/**
 * TRES VÍDEOS DE PRUEBA en «Vídeo de la tarjeta» de tres categorías técnicas, SOLO en el PREVIEW
 * (tanda 27, t6), para ver el efecto con vídeo mientras Juan Pablo sube los reales por el panel.
 *
 *   npm run preview:ejecutar -- npx.cmd payload run scripts/repuestos/video-tarjeta-preview.ts ver
 *   npm run preview:ejecutar -- npx.cmd payload run scripts/repuestos/video-tarjeta-preview.ts aplicar carpeta=<dir>
 *   npm run preview:ejecutar -- npx.cmd payload run scripts/repuestos/video-tarjeta-preview.ts retirar
 *
 * - `ver`: las categorías de la portada en su orden, con su foto y su vídeo.
 * - `aplicar`: sube `prueba-tarjeta-1.mp4`, `-2` y `-3` de `carpeta=` (cuadrados, generados aparte,
 *   sin nada real) a «Vídeos», con la foto de la tarjeta como póster, y los pone en la PRIMERA, la
 *   TERCERA y la QUINTA categoría de la portada (primera columna, centro y última de la fila de 5).
 *   Guarda en el manifiesto lo que había antes.
 * - `retirar`: devuelve el campo a lo de antes (si sigue con el vídeo de prueba) y borra los vídeos.
 *
 * SOLO preview: el guardián del hero de prueba antes de conectar y la guarda del almacén del Blob.
 * Después, revalidar el preview (o redesplegar).
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { getPayload } from "payload";

import { exigirAlmacen } from "../blob/exigirAlmacen";
import { puedeTocarHeroDePrueba } from "../../src/lib/portada/heroPrueba";

const args = process.argv.slice(2);
const modo = args.find((a) => ["ver", "aplicar", "retirar"].includes(a));
const valorDe = (k: string) => args.find((a) => a.startsWith(`${k}=`))?.slice(k.length + 1);
// Para fallar se LANZA: `payload run` sale con 0 tras el import y pisaría un `exitCode` (§10.25).
const fallar = (m: string): never => {
  const e = new Error(`[video-tarjeta] ✗ ${m}`);
  e.stack = e.message;
  throw e;
};
if (!modo) fallar("indica el modo: ver, aplicar o retirar");
const v = puedeTocarHeroDePrueba(process.env.DATABASE_URI, process.env.BLOB_READ_WRITE_TOKEN);
if (!v.permitido) fallar(`NO se hace nada: ${v.motivo}`);
if (modo !== "ver") exigirAlmacen("[video-tarjeta]");

const MANIFIESTO = path.join(
  os.homedir(),
  "Desktop",
  "partequipos-cierre",
  "manifiesto-video-tarjeta-preview.json",
);
const MARCA = "PRUEBA T27-T6 —";
const POSICIONES = [0, 2, 4];

process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { default: config } = await import("../../src/payload.config");
const payload = await getPayload({ config });
const log = (m: string) => process.stdout.write(`[video-tarjeta] ${m}\n`);
const idDe = (r: unknown) =>
  typeof r === "number" ? r : r && typeof r === "object" ? (r as { id: number }).id : null;

type Manifiesto = {
  inicio: string;
  cambios: { categoria: number; nombre: string; antes: number | null; video: number }[];
};

const deLaPortada = async () =>
  (
    await payload.find({
      collection: "categorias-tecnicas",
      where: { enPortada: { equals: true } },
      sort: "_order",
      depth: 0,
      limit: 0,
      overrideAccess: true,
    })
  ).docs;

if (modo === "ver") {
  for (const [i, c] of (await deLaPortada()).entries())
    log(
      `${i + 1}. id ${c.id} · ${c.nombre} · foto ${idDe(c.imagen) ?? "—"} · vídeo ${idDe(c.videoTarjeta) ?? "—"}`,
    );
} else if (modo === "aplicar") {
  if (fs.existsSync(MANIFIESTO)) fallar("ya hay un manifiesto: retira antes de volver a aplicar");
  const carpeta = valorDe("carpeta") ?? fallar("falta carpeta=<dir con prueba-tarjeta-N.mp4>");
  const cats = await deLaPortada();
  const elegidas = POSICIONES.map((p) => cats[p]).filter((c) => c !== undefined);
  if (elegidas.length < 3) fallar(`la portada tiene ${cats.length} categorías; hacen falta 5`);
  const m: Manifiesto = { inicio: new Date().toISOString(), cambios: [] };
  for (const [i, c] of elegidas.entries()) {
    const poster = idDe(c.imagen) ?? idDe(c.imagenPortada);
    if (!poster) fallar(`«${c.nombre}» no tiene foto para el póster`);
    const fichero = path.join(carpeta, `prueba-tarjeta-${i + 1}.mp4`);
    if (!fs.existsSync(fichero)) fallar(`no existe ${fichero}`);
    const video = await payload.create({
      collection: "videos",
      data: {
        descripcion: `${MARCA} vídeo de prueba ${i + 1} de la tarjeta`,
        poster: poster!,
        decorativo: true,
      },
      filePath: fichero,
      overrideAccess: true,
    });
    m.cambios.push({
      categoria: c.id,
      nombre: c.nombre,
      antes: idDe(c.videoTarjeta),
      video: video.id,
    });
    // Al manifiesto en cada paso: si algo falla a medias, la retirada sabe qué deshacer.
    fs.writeFileSync(MANIFIESTO, JSON.stringify(m, null, 2));
    await payload.update({
      collection: "categorias-tecnicas",
      id: c.id,
      data: { videoTarjeta: video.id },
      overrideAccess: true,
    });
    log(`«${c.nombre}» (id ${c.id}) ← vídeo ${video.id} (${video.filesize} bytes) ${video.url}`);
  }
  log(`HECHO. Manifiesto: ${MANIFIESTO}. Revalida el preview.`);
} else {
  if (!fs.existsSync(MANIFIESTO)) fallar("no hay manifiesto: nada que retirar");
  const m = JSON.parse(fs.readFileSync(MANIFIESTO, "utf8")) as Manifiesto;
  for (const c of m.cambios) {
    const actual = await payload
      .findByID({
        collection: "categorias-tecnicas",
        id: c.categoria,
        depth: 0,
        overrideAccess: true,
      })
      .catch(() => null);
    if (actual && idDe(actual.videoTarjeta) === c.video) {
      await payload.update({
        collection: "categorias-tecnicas",
        id: c.categoria,
        data: { videoTarjeta: c.antes },
        overrideAccess: true,
      });
      log(`«${c.nombre}»: vídeo devuelto a ${c.antes ?? "vacío"}`);
    } else log(`«${c.nombre}»: ya no tiene el vídeo de prueba; se respeta lo que hay`);
    await payload
      .delete({ collection: "videos", id: c.video, overrideAccess: true })
      .catch(() => {});
    const queda = await payload
      .findByID({ collection: "videos", id: c.video, overrideAccess: true })
      .catch(() => null);
    log(`vídeo ${c.video}: ${queda ? "SIGUE" : "borrado"}`);
  }
  fs.renameSync(MANIFIESTO, `${MANIFIESTO}.retirado-${Date.now()}`);
  log("HECHO. Revalida el preview.");
}
process.exit(0);
