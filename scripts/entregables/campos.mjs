/**
 * Genera docs/entregables/panel/18-referencia-campos.md desde la configuración real de Payload:
 * importa cada colección y global de src/ (sin base de datos ni servidor) y recorre sus campos.
 *
 *   npx tsx scripts/entregables/campos.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const raiz = path.resolve(import.meta.dirname, "..", "..");
const salida = path.join(raiz, "docs", "entregables", "panel", "18-referencia-campos.md");

const { ETIQUETAS_DEL_MENU, GRUPOS_DEL_MENU, SOLO_ADMINISTRADOR } = await import(
  pathToFileURL(path.join(raiz, "src/lib/panel/menu.ts")).href
);

async function cargar(dir) {
  const out = [];
  for (const f of fs.readdirSync(path.join(raiz, "src", dir)).sort()) {
    if (!f.endsWith(".ts") || f.endsWith(".test.ts")) continue;
    const mod = await import(pathToFileURL(path.join(raiz, "src", dir, f)).href);
    for (const v of Object.values(mod))
      if (v && typeof v === "object" && v.slug && Array.isArray(v.fields)) out.push(v);
  }
  return out;
}
const listas = [...(await cargar("collections")), ...(await cargar("globals"))];

const texto = (v) => {
  if (v == null) return "";
  if (typeof v === "string") return v;
  if (typeof v === "object") return v.es ?? Object.values(v)[0] ?? "";
  return "";
};
const limpia = (s) => String(s).replace(/\s+/g, " ").replace(/\|/g, "\|").trim();

/** Aplana los campos, entrando en pestañas, filas y grupos (el nombre del grupo precede). */
function aplanar(campos, prefijo = "") {
  const filas = [];
  for (const c of campos ?? []) {
    if (c.type === "tabs") {
      for (const t of c.tabs) filas.push(...aplanar(t.fields, prefijo));
      continue;
    }
    if (c.type === "row" || c.type === "collapsible") {
      filas.push(...aplanar(c.fields, prefijo));
      continue;
    }
    if (!c.name) continue;
    if (c.admin?.hidden === true || c.type === "ui") continue;
    const etiqueta = texto(c.label) || c.name;
    const base = prefijo ? `${prefijo} › ${etiqueta}` : etiqueta;
    if (c.type === "group") {
      filas.push(...aplanar(c.fields, base));
      continue;
    }
    filas.push({
      etiqueta: base,
      ayuda: texto(c.admin?.description),
      obligatorio: c.required === true,
    });
    if (c.type === "array" || c.type === "blocks") {
      const subs = c.type === "array" ? [c] : c.blocks;
      for (const b of subs) {
        const nombre =
          c.type === "array" ? base : `${base} › ${texto(b.labels?.singular) || b.slug}`;
        filas.push(...aplanar(b.fields, nombre));
      }
    }
  }
  return filas;
}

const porGrupo = new Map();
for (const l of listas) {
  const grupo = texto(l.admin?.group) || "Sin grupo";
  const nombre = ETIQUETAS_DEL_MENU[l.slug] ?? texto(l.labels?.plural) ?? texto(l.label) ?? l.slug;
  if (!porGrupo.has(grupo)) porGrupo.set(grupo, []);
  porGrupo.get(grupo).push({ l, nombre });
}

let md = `# Referencia de campos\n\nPara cada lista del panel: cada campo con su etiqueta, la ayuda que aparece bajo él y si es obligatorio. Es una consulta: no hace falta leerla de seguida.\n\n<!-- Generado por scripts/entregables/campos.mjs desde src/collections y src/globals. No editar a mano. -->\n\n`;
for (const g of [...GRUPOS_DEL_MENU, "Sin grupo"]) {
  const items = porGrupo.get(g);
  if (!items) continue;
  md += `## ${g}\n\n`;
  for (const { l, nombre } of items.sort((a, b) => a.nombre.localeCompare(b.nombre, "es"))) {
    const filas = aplanar(l.fields);
    if (!filas.length) continue;
    md += `### ${nombre}${SOLO_ADMINISTRADOR.has(l.slug) ? " (solo administradores)" : ""}\n\n| Campo | Ayuda | Obligatorio |\n| --- | --- | --- |\n`;
    for (const f of filas)
      md += `| ${limpia(f.etiqueta)} | ${limpia(f.ayuda) || "—"} | ${f.obligatorio ? "Sí" : "No"} |\n`;
    md += "\n";
  }
}
fs.writeFileSync(salida, md);
process.stdout.write(`✓ ${salida}: ${listas.length} listas\n`);
