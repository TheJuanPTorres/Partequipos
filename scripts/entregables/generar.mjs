/**
 * Genera los entregables (PDF y Word) desde la fuente en Markdown de docs/entregables/.
 *
 *   npm run entregables [-- <documento>]      (sin argumento, todos los de documentos.json)
 *
 * Cadena: Markdown → Pandoc (WebAssembly, `pandoc-wasm`) → Typst (`@myriaddreamin/typst-ts-node-compiler`)
 * → PDF; y Markdown → Pandoc → .docx, al que `jszip` le pone la letra y los colores de la marca.
 * Todo son dependencias de desarrollo de npm: no hay que instalar ningún programa.
 *
 * Salida (FUERA del repositorio): Desktop/partequipos-cierre/entregables/ (`ENTREGABLES_SALIDA` la cambia).
 * Las capturas se leen de <salida>/capturas/ y las genera `npm run entregables:capturas`.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { NodeCompiler } from "@myriaddreamin/typst-ts-node-compiler";
import JSZip from "jszip";
import { convert } from "pandoc-wasm";

const raiz = path.resolve(import.meta.dirname, "..", "..");
const fuente = path.join(raiz, "docs", "entregables");
const salida =
  process.env.ENTREGABLES_SALIDA ??
  path.join(os.homedir(), "Desktop", "partequipos-cierre", "entregables");
const config = JSON.parse(fs.readFileSync(path.join(fuente, "documentos.json"), "utf8"));
const decir = (t) => process.stdout.write(`${t}\n`);

const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: raiz })
  .toString()
  .trim();
const fecha = new Date().toISOString().slice(0, 10);

fs.mkdirSync(path.join(salida, "capturas"), { recursive: true });
fs.mkdirSync(path.join(salida, "marca"), { recursive: true });
fs.copyFileSync(
  path.join(raiz, "public", "logo-partequipos.png"),
  path.join(salida, "marca", "logo.png"),
);
fs.copyFileSync(
  path.join(import.meta.dirname, "plantilla.typ"),
  path.join(salida, "plantilla.typ"),
);

const pedidos = process.argv.slice(2);
const ids = pedidos.length ? pedidos : Object.keys(config.documentos);

/** Todo el Markdown del documento, en su orden, sin la cabecera YAML. */
function leerFuente(doc) {
  return doc.ficheros
    .map((f) => fs.readFileSync(path.join(fuente, f), "utf8").replace(/^---[\s\S]*?\n---\n/, ""))
    .join("\n\n");
}

/** Las imágenes que cita el Markdown, como Blob para Pandoc (Word). */
function imagenesDe(md) {
  const files = {};
  for (const m of md.matchAll(/\]\((capturas\/[^)\s]+)\)/g)) {
    const ruta = path.join(salida, m[1]);
    if (!fs.existsSync(ruta))
      throw new Error(`Falta la captura ${m[1]}: npm run entregables:capturas`);
    files[path.basename(m[1])] = new Blob([fs.readFileSync(ruta)]);
  }
  return files;
}

async function pdf(id, doc, md) {
  const r = await convert(
    { from: "markdown+smart", to: "typst", wrap: "none" },
    md,
    imagenesDe(md),
  );
  if (r.stderr?.includes("ERROR")) throw new Error(r.stderr);
  const cambios = doc.cambios
    .map((fila) => fila.map((c) => `[${c}]`).join(", "))
    .map((f) => `(${f}),`)
    .join("\n");
  const q = (s) => JSON.stringify(s);
  const principal = `#import "plantilla.typ": documento
#show: documento.with(
  titulo: ${q(doc.titulo)}, subtitulo: ${q(doc.subtitulo)}, version: ${q(doc.version)},
  fecha: ${q(fecha)}, autor: ${q(config.autor)}, commit: ${q(commit)},
  cambios: (${cambios}),
)
${r.stdout}`;
  const typ = path.join(salida, `${id}.typ`);
  fs.writeFileSync(typ, principal);
  const compilador = NodeCompiler.create({ workspace: salida });
  fs.writeFileSync(path.join(salida, `${id}.pdf`), compilador.pdf({ mainFilePath: typ }));
  if (!process.env.ENTREGABLES_CONSERVAR_TYP) fs.rmSync(typ);
}

/** Letra y colores de la marca en el .docx de Pandoc, y encabezado y pie con la página. */
async function word(id, doc, md) {
  const meta = `---\ntitle: ${JSON.stringify(doc.titulo)}\nsubtitle: ${JSON.stringify(doc.subtitulo)}\nauthor: ${JSON.stringify(config.autor)}\ndate: ${JSON.stringify(`${fecha} · versión ${doc.version} · revisión ${commit}`)}\nlang: es-CO\n---\n\n`;
  const r = await convert(
    {
      from: "markdown+smart",
      to: "docx",
      "output-file": `${id}.docx`,
      "table-of-contents": true,
      "toc-depth": 2,
      "number-sections": true,
    },
    // El sistema de ficheros de pandoc-wasm no crea carpetas: las imágenes van planas (sin «capturas/»).
    meta + md.replaceAll("](capturas/", "]("),
    imagenesDe(md),
  );
  const zip = await JSZip.loadAsync(await r.files[`${id}.docx`].arrayBuffer());
  let estilos = await zip.file("word/styles.xml").async("string");
  const fuenteMarca = '<w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial" w:eastAsia="Arial"/>';
  estilos = estilos
    .replace(/<w:rFonts [^>]*\/>/g, fuenteMarca)
    .replace(
      /(<w:style [^>]*w:styleId="(?:Heading[12]|Title)"[\s\S]*?<w:color )w:val="[0-9A-Fa-f]{6}"/g,
      '$1w:val="E5242D"',
    )
    .replace(
      /(<w:style [^>]*w:styleId="Heading3"[\s\S]*?<w:color )w:val="[0-9A-Fa-f]{6}"/g,
      '$1w:val="100F0F"',
    );
  zip.file("word/styles.xml", estilos);

  const ns =
    'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  zip.file(
    "word/header1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:hdr ${ns}><w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="8" w:space="1" w:color="E5242D"/></w:pBdr></w:pPr><w:r><w:rPr><w:color w:val="6B6B6B"/><w:sz w:val="17"/></w:rPr><w:t xml:space="preserve">Partequipos · ${doc.titulo} · versión ${doc.version}</w:t></w:r></w:p></w:hdr>`,
  );
  zip.file(
    "word/footer1.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${ns}><w:p><w:pPr><w:jc w:val="right"/></w:pPr><w:r><w:rPr><w:color w:val="6B6B6B"/><w:sz w:val="17"/></w:rPr><w:t xml:space="preserve">${fecha} · revisión ${commit} · página </w:t></w:r><w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`,
  );
  let rels = await zip.file("word/_rels/document.xml.rels").async("string");
  rels = rels.replace(
    "</Relationships>",
    '<Relationship Id="rIdPqH" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/><Relationship Id="rIdPqF" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>',
  );
  zip.file("word/_rels/document.xml.rels", rels);
  let tipos = await zip.file("[Content_Types].xml").async("string");
  tipos = tipos.replace(
    "</Types>",
    '<Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>',
  );
  zip.file("[Content_Types].xml", tipos);
  let cuerpo = await zip.file("word/document.xml").async("string");
  const refs =
    '<w:headerReference w:type="default" r:id="rIdPqH"/><w:footerReference w:type="default" r:id="rIdPqF"/>';
  cuerpo = /<w:sectPr[^>]*>/.test(cuerpo)
    ? cuerpo.replace(/(<w:sectPr[^>]*>)/, `$1${refs}`)
    : cuerpo;
  zip.file("word/document.xml", cuerpo);
  fs.writeFileSync(
    path.join(salida, `${id}.docx`),
    await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" }),
  );
}

for (const id of ids) {
  const doc = config.documentos[id];
  if (!doc) throw new Error(`No existe el documento «${id}» en documentos.json`);
  const md = leerFuente(doc);
  await pdf(id, doc, md);
  await word(id, doc, md);
  decir(`✓ ${id}: ${path.join(salida, `${id}.pdf`)} y .docx`);
}
