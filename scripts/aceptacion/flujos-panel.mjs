/**
 * FLUJOS DE ACEPTACIÓN DEL PANEL (tanda 27, t7). No duplican nada: envuelven `panel:revision` y
 * `filas-qa-borradores.ts`, que ya inician sesión con la cuenta de editor y solo tocan filas «QA-».
 * Sin el fichero de la cuenta en esta copia, se OMITEN (los corre quien la tiene).
 */
import fs from "node:fs";

const CUENTA = ".env.editor-preview.local";
const REVISION = ["-y", "-p", "playwright-core@1.63.0", "node", "scripts/qa/revision-panel.mjs"];
const FILAS = ["payload", "run", "scripts/qa/filas-qa-borradores.ts"];

function exigirCuenta(ctx) {
  if (!fs.existsSync(CUENTA)) ctx.omitir("Esta copia no tiene la cuenta de editor del preview.");
}

export const FLUJOS_PANEL = [
  {
    id: "P01",
    grupo: "Panel",
    nombre: "Acceso al panel con la cuenta de editor",
    descripcion: "Envuelve `panel:revision <preview> acceso`.",
    async correr(ctx) {
      exigirCuenta(ctx);
      const r = await ctx.paso("panel:revision acceso", () =>
        ctx.ejecutar("panel:revision acceso", "npx", [...REVISION, ctx.origen, "acceso"]),
      );
      ctx.comprobar(r.codigo === 0, "la revisión del acceso falló (ver su salida)");
    },
  },
  {
    id: "P02",
    grupo: "Panel",
    nombre: "Crear filas QA- y publicar y despublicar en bloque",
    descripcion: "ESCRIBE en el preview: 2 artículos y 2 páginas «QA- publicar en bloque».",
    async correr(ctx) {
      exigirCuenta(ctx);
      const crear = await ctx.paso("crear las filas QA-", () =>
        ctx.ejecutar("crear filas QA-", "npx", [...FILAS, "crear"]),
      );
      ctx.comprobar(crear.codigo === 0, "no se pudieron crear las filas QA-");
      const r = await ctx.paso("panel:revision publicar", () =>
        ctx.ejecutar("panel:revision publicar", "npx", [...REVISION, ctx.origen, "publicar"]),
      );
      ctx.comprobar(r.codigo === 0 && !/✗/.test(r.salida), "publicar en bloque falló");
    },
  },
  {
    id: "P03",
    grupo: "Panel",
    nombre: "Retirar las filas QA-: no queda ninguna",
    async correr(ctx) {
      exigirCuenta(ctx);
      const r = await ctx.paso("retirar las filas QA-", () =>
        ctx.ejecutar("retirar filas QA-", "npx", [...FILAS, "retirar"]),
      );
      ctx.comprobar(r.codigo === 0, "la retirada de las filas QA- falló");
    },
  },
];
