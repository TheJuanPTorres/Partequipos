import { puedeTocarHeroDePrueba } from "../../src/lib/portada/heroPrueba";

const modo = process.argv.slice(2).find((a) => ["sembrar", "estado", "eliminar"].includes(a));
const v = puedeTocarHeroDePrueba(process.env.DATABASE_URI, process.env.BLOB_READ_WRITE_TOKEN);
if (!v.permitido) throw new Error(`NO: ${v.motivo}`);
process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { getPayload } = await import("payload");
const sharp = (await import("sharp")).default;
const config = (await import("@payload-config")).default;
const payload = await getPayload({ config });
const MARCA = "QA-T30-T1";
const buscarMedia = async () =>
  (await payload.find({ collection: "media", where: { alt: { equals: `${MARCA} foto de prueba` } }, limit: 5, depth: 0 })).docs;
const testimonio = async () =>
  (await payload.find({ collection: "testimonios", where: { nombre: { equals: `${MARCA} testimonio` } }, limit: 1, depth: 0 })).docs[0];
const pagina = async () =>
  (await payload.find({ collection: "paginas", where: { slug: { equals: "qa-t30-t1" } }, limit: 1, depth: 0, draft: true })).docs[0];

if (modo === "sembrar") {
  const png = await sharp({ create: { width: 64, height: 48, channels: 3, background: "#c8102e" } }).png().toBuffer();
  const m = await payload.create({
    collection: "media",
    data: { alt: `${MARCA} foto de prueba` },
    file: { data: png, mimetype: "image/png", name: "qa-t30-t1.png", size: png.length },
    overrideAccess: true,
  });
  const t = await payload.create({
    collection: "testimonios",
    data: { nombre: `${MARCA} testimonio`, cita: "Prueba de la tanda 30.", foto: m.id, publicado: false } as never,
    overrideAccess: true,
  });
  const contenido = {
    root: { type: "root", version: 1, format: "", indent: 0, direction: null, children: [
      { type: "paragraph", version: 1, format: "", indent: 0, direction: null, textFormat: 0, children: [{ type: "text", version: 1, text: "Antes de la foto.", format: 0, style: "", mode: "normal", detail: 0 }] },
      { type: "upload", version: 3, format: "", id: "qa-t30", fields: null, relationTo: "media", value: m.id },
    ] },
  };
  const p = await payload.create({
    collection: "paginas",
    data: { titulo: `${MARCA} página de prueba`, slug: "qa-t30-t1", contenido, _status: "draft" } as never,
    draft: true,
    overrideAccess: true,
  });
  console.log(JSON.stringify({ media: m.id, testimonio: t.id, pagina: p.id }));
} else if (modo === "eliminar") {
  for (const m of await buscarMedia()) {
    await payload.delete({ collection: "media", id: m.id, overrideAccess: true });
    console.log(`eliminada media ${m.id}`);
  }
}
const t = await testimonio();
const p = await pagina();
const nodos = JSON.stringify((p as { contenido?: unknown } | undefined)?.contenido ?? null);
console.log(JSON.stringify({
  media: (await buscarMedia()).map((m) => m.id),
  testimonio: t?.id, fotoDelTestimonio: (t as { foto?: unknown } | undefined)?.foto ?? null,
  pagina: p?.id, subidasEnElTexto: (nodos.match(/"type":"upload"/g) ?? []).length,
}));
