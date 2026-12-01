/**
 * PÁGINAS DE PRUEBA DEL MODO «CÓDIGO» Y DEL BLOQUE «HTML» (tanda 27, tarea 4), SOLO EN EL PREVIEW.
 *
 *   npm run preview:ejecutar -- payload run scripts/paginas/paginas-codigo-prueba.ts crear|retirar
 *
 * - `crear`: dos páginas PUBLICADAS en el preview, con «PRUEBA T4 —» en el título:
 *   `prueba-t4-codigo` (modo Código: la landing de campaña de la guía, con formulario, vídeo y
 *   WhatsApp) y `prueba-t4-bloque-html` (modo Bloques con dos bloques «HTML»: la rejilla de tres
 *   tarjetas y la tabla). Pasan por el gancho de limpieza como cualquier guardado.
 * - `permisos`: comprueba POR SU EFECTO (§10.15), con la API local y el acceso real
 *   (`overrideAccess: false`), lo que puede hacer un editor sin «Puede usar código» y uno con él.
 *   Solo toca estas dos páginas y deja su contenido como estaba.
 * - `retirar`: las borra (con sus versiones) y comprueba que no queda ninguna.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";
import {
  CSS_LANDING,
  CSS_TARJETAS,
  IMAGEN_EJEMPLO,
  LANDING_CAMPANA,
  REJILLA_TARJETAS,
  TABLA,
} from "../../src/lib/html/fragmentos";

const modo = process.argv.find((a) => a === "crear" || a === "retirar" || a === "permisos");
if (!modo) throw new Error("Uso: crear | permisos | retirar");
if (process.env.ENTORNO_PREVIEW !== "1") {
  throw new Error("Solo con npm run preview:ejecutar (entorno del preview).");
}
const v = veredictoEntornoPreview({
  DATABASE_URI: process.env.DATABASE_URI,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  VERCEL_AUTOMATION_BYPASS_SECRET: process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
});
if (!v.valido) throw new Error(`No es el preview: ${v.motivo}`);

process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { default: config } = await import("../../src/payload.config");
const { getPayload } = await import("payload");
const payload = await getPayload({ config });

const SLUGS = ["prueba-t4-codigo", "prueba-t4-bloque-html"] as const;
const MARCA = "PRUEBA T4 —";

const buscar = async () =>
  (
    await payload.find({
      collection: "paginas",
      where: { slug: { in: [...SLUGS] } },
      draft: true,
      depth: 0,
      limit: 10,
    })
  ).docs;

if (modo === "crear") {
  if ((await buscar()).length) throw new Error("Ya existen; `retirar` primero.");
  // Una foto real del preview para la rejilla, en lugar de la de ejemplo (que no existe).
  const foto = (
    await payload.find({
      collection: "media",
      where: { mimeType: { in: ["image/webp", "image/jpeg"] } },
      depth: 0,
      limit: 1,
      sort: "-createdAt",
    })
  ).docs[0];
  const rejilla = foto?.url ? REJILLA_TARJETAS.replace(IMAGEN_EJEMPLO, foto.url) : REJILLA_TARJETAS;

  const codigo = await payload.create({
    collection: "paginas",
    data: {
      titulo: `${MARCA} Jornada de puertas abiertas (modo Código)`,
      slug: SLUGS[0],
      construccion: "codigo",
      codigo: { mostrarTitulo: false, html: LANDING_CAMPANA, css: CSS_LANDING },
      _status: "published",
    },
  });
  const bloques = await payload.create({
    collection: "paginas",
    data: {
      titulo: `${MARCA} Página con bloques «HTML»`,
      slug: SLUGS[1],
      bloques: [
        { blockType: "codigoHtml", html: rejilla, css: CSS_TARJETAS },
        { blockType: "codigoHtml", html: TABLA, css: "" },
      ],
      _status: "published",
    },
  });
  for (const p of [codigo, bloques]) {
    const avisos = [
      p.codigo?.avisos,
      ...(p.bloques ?? []).map((b) => ("avisos" in b ? b.avisos : null)),
    ].filter(Boolean);
    console.log(
      `✓ /${p.slug}/ (id ${p.id}, ${p._status})${avisos.length ? ` · avisos: ${avisos.join(" | ")}` : " · sin avisos"}`,
    );
  }
} else if (modo === "permisos") {
  const docs = await buscar();
  const pag = docs.find((d) => d.slug === SLUGS[0]);
  const blo = docs.find((d) => d.slug === SLUGS[1]);
  if (!pag || !blo) throw new Error("Faltan las páginas de prueba: `crear` primero.");
  // Usuarios en memoria, con la forma que ve el acceso (no se crean cuentas ni se cambian roles).
  // El id es el de una cuenta real del preview: «último editor» lo guarda con clave foránea.
  const cuenta = (await payload.find({ collection: "users", depth: 0, limit: 1 })).docs[0];
  if (!cuenta) throw new Error("El preview no tiene ningún usuario.");
  const editor = { id: cuenta.id, collection: "users", rol: "editor", puedeUsarCodigo: false };
  const conPermiso = { ...editor, puedeUsarCodigo: true };
  let fallos = 0;
  const comprobar = (bien: boolean, que: string) => {
    console.log(`${bien ? "✓" : "✗"} ${que}`);
    if (!bien) fallos++;
  };
  const leer = (id: number) =>
    payload.findByID({ collection: "paginas", id, draft: true, depth: 0 });
  const como = (user: object, id: number, data: Record<string, unknown>) =>
    payload.update({
      collection: "paginas",
      id,
      data,
      draft: true,
      overrideAccess: false,
      user: user as never,
    });
  // Rechazado, y por el gancho de permisos (no por cualquier otro error).
  const falla = async (f: () => Promise<unknown>) => {
    try {
      await f();
      return false;
    } catch (e) {
      const texto = JSON.stringify((e as { data?: unknown }).data ?? String(e));
      return texto.includes("Puede usar código");
    }
  };

  const antes = await leer(pag.id);
  await como(editor, pag.id, { titulo: `${antes.titulo} ·` });
  const tras = await leer(pag.id);
  comprobar(
    tras.titulo === `${antes.titulo} ·` && tras.codigo?.html === antes.codigo?.html,
    "editor: cambia el título de una página en modo Código y el HTML sigue igual",
  );
  await como(editor, pag.id, {
    titulo: antes.titulo,
    codigo: { ...tras.codigo, html: "<p>cambiado por un editor</p>" },
    construccion: "bloques",
  });
  const tras2 = await leer(pag.id);
  comprobar(
    tras2.codigo?.html === antes.codigo?.html && tras2.construccion === "codigo",
    "editor: su HTML y su cambio de modo no se aplican (campos de solo lectura)",
  );
  const bloquesAntes = (await leer(blo.id)).bloques ?? [];
  comprobar(
    await falla(() =>
      como(editor, blo.id, {
        bloques: [...bloquesAntes, { blockType: "codigoHtml", html: "<p>nuevo</p>" }],
      }),
    ),
    "editor: añadir un bloque «HTML» se rechaza",
  );
  comprobar(
    await falla(() => como(editor, blo.id, { bloques: [...bloquesAntes].reverse() })),
    "editor: mover los bloques «HTML» se rechaza",
  );
  comprobar(
    await falla(() => como(editor, blo.id, { bloques: bloquesAntes.slice(1) })),
    "editor: quitar un bloque «HTML» se rechaza",
  );
  comprobar(
    JSON.stringify((await leer(blo.id)).bloques) === JSON.stringify(bloquesAntes),
    "editor: los bloques siguen como estaban",
  );
  await como(conPermiso, pag.id, {
    codigo: { ...tras2.codigo, html: `${antes.codigo?.html}<script>alert(1)</script>` },
  });
  const tras3 = await leer(pag.id);
  comprobar(
    tras3.codigo?.html === antes.codigo?.html && /<script>/.test(tras3.codigo?.avisos ?? ""),
    "con permiso: el cambio se guarda LIMPIO y el panel dice qué se quitó",
  );
  // Deja la página como estaba (vuelve a guardar el HTML de antes, sin avisos).
  await como(conPermiso, pag.id, { codigo: { ...tras3.codigo, html: `${antes.codigo?.html} ` } });
  await payload.update({
    collection: "paginas",
    id: pag.id,
    data: { codigo: { ...antes.codigo }, _status: "published" },
  });
  await payload.update({
    collection: "paginas",
    id: blo.id,
    data: { _status: "published" },
  });
  if (fallos) throw new Error(`${fallos} comprobaciones fallaron`);
} else {
  for (const d of await buscar())
    await payload.delete({ collection: "paginas", id: d.id, overrideAccess: true });
  const quedan = (await buscar()).length;
  console.log(`${quedan === 0 ? "✓" : "✗"} quedan ${quedan} páginas de prueba`);
  if (quedan) throw new Error("Quedan páginas de prueba");
}
