import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { CollectionConfig } from "payload";

import { ICONOS_DE_GRUPO } from "../components/admin/Nav/iconos";
import { GRUPOS_DEL_MENU } from "../lib/panel/menu";

/**
 * Una colección sin `admin.group` no da error: Payload la mete en silencio en
 * «Colecciones», el grupo por defecto, que es justo el cajón de sastre que la
 * agrupación del menú eliminó (2026-09-17). Esta prueba convierte ese olvido en
 * un fallo de CI.
 */
// Desde la F1 del rediseño (2026-10-06): los 8 grupos de `src/lib/panel/menu.ts`.
const GRUPOS_APROBADOS: string[] = [...GRUPOS_DEL_MENU];

const dir = path.dirname(fileURLToPath(import.meta.url));

async function cargarColecciones(): Promise<CollectionConfig[]> {
  const ficheros = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  const colecciones: CollectionConfig[] = [];
  for (const fichero of ficheros) {
    const modulo: Record<string, unknown> = await import(
      pathToFileURL(path.join(dir, fichero)).href
    );
    for (const exportado of Object.values(modulo)) {
      if (
        typeof exportado === "object" &&
        exportado !== null &&
        "slug" in exportado &&
        "fields" in exportado
      ) {
        colecciones.push(exportado as CollectionConfig);
      }
    }
  }
  return colecciones;
}

describe("grupos del menú del panel", () => {
  // 23 desde la fase B de la home (2026-09-23): videos, sedes, testimonios y
  // preguntas-frecuentes. Si este número cambia, revisa que la nueva tenga grupo.
  // 24 desde el mapa animado de Nosotros (2026-10-04): animaciones.
  // 25 desde la ficha de producto V2 (2026-10-05): documentos.
  // 26 desde las marcas de usados (paso b del marketplace, 2026-10-13): marcas-usada.
  // 27 desde la tipografía del título del hero (2026-10-17): fuentes. 28 desde el buscador (2026-11-18): búsquedas sin resultado. 29 desde los atributos de ficha (2026-11-23). 31 desde el constructor de formularios (2026-11-27).
  it("encuentra las 31 colecciones", async () => {
    assert.equal((await cargarColecciones()).length, 31);
  });

  it("toda colección tiene un grupo aprobado", async () => {
    for (const coleccion of await cargarColecciones()) {
      const grupo = coleccion.admin?.group;
      assert.ok(
        typeof grupo === "string" && GRUPOS_APROBADOS.includes(grupo),
        `«${coleccion.slug}» tiene grupo ${JSON.stringify(grupo)}: caería en «Colecciones»`,
      );
    }
  });

  /*
   * Los globales también salen en el menú (F1: «Partes del sitio» es solo de
   * globales). Un global sin grupo aprobado caería igual en otro cajón.
   */
  it("todo global tiene un grupo aprobado", async () => {
    // Todos los ficheros de `src/globals`, no una lista a mano: uno nuevo
    // queda cubierto sin tocar la prueba.
    const carpeta = path.join(dir, "..", "globals");
    const ficheros = readdirSync(carpeta).filter(
      (f) => f.endsWith(".ts") && !f.endsWith(".test.ts"),
    );
    const globales: { slug?: string; admin?: { group?: unknown } }[] = [];
    for (const fichero of ficheros) {
      const modulo: Record<string, unknown> = await import(
        pathToFileURL(path.join(carpeta, fichero)).href
      );
      for (const exportado of Object.values(modulo)) {
        if (typeof exportado === "object" && exportado !== null && "slug" in exportado) {
          globales.push(exportado as { slug?: string; admin?: { group?: unknown } });
        }
      }
    }
    assert.ok(globales.length >= 4, "no encuentra los globales");
    for (const global of globales) {
      const grupo = global?.admin?.group;
      assert.ok(
        typeof grupo === "string" && GRUPOS_APROBADOS.includes(grupo),
        `el global «${global?.slug}» tiene grupo ${JSON.stringify(grupo)}`,
      );
    }
  });

  it("detecta una colección sin grupo (comprobación del propio guardián)", () => {
    const sinGrupo = { slug: "inventada", admin: {} } as CollectionConfig;
    const grupo = sinGrupo.admin?.group;
    assert.equal(typeof grupo === "string" && GRUPOS_APROBADOS.includes(grupo), false);
  });

  /*
   * El menú propio (src/components/admin/Nav) pone un icono por grupo. Si
   * alguien renombra un grupo y olvida el icono, el grupo se queda sin él y no
   * avisa nada: el panel sigue funcionando.
   */
  it("todo grupo aprobado tiene icono en el menú", () => {
    for (const grupo of GRUPOS_APROBADOS) {
      assert.ok(
        (ICONOS_DE_GRUPO as Record<string, unknown>)[grupo],
        `el grupo «${grupo}» no tiene icono asignado`,
      );
    }
  });

  it("no hay iconos de grupos que ya no existen", () => {
    for (const nombre of Object.keys(ICONOS_DE_GRUPO)) {
      assert.ok(GRUPOS_APROBADOS.includes(nombre), `«${nombre}» ya no es un grupo del menú`);
    }
  });

  it("detecta un grupo sin icono (comprobación del propio guardián)", () => {
    // Si esto empezara a pasar, el mapa tendría una entrada comodín y la
    // comprobación de arriba dejaría de proteger nada.
    assert.equal(
      (ICONOS_DE_GRUPO as Record<string, unknown>)["Grupo inventado para la prueba"],
      undefined,
    );
  });
});

/*
 * Dos cosas que el menú propio NO pinta, porque sus componentes no se exportan o
 * no se usan. Si algún día se configuran, desaparecerían en silencio del panel:
 * estas pruebas lo convierten en un fallo de CI que apunta al fichero correcto.
 */
describe("lo que el menú propio no puede pintar", () => {
  it("settingsMenu y las carpetas siguen sin configurarse", async () => {
    const { default: config } = (await import("../payload.config")) as {
      default: Promise<{
        admin?: { components?: { settingsMenu?: unknown } };
        folders?: unknown;
      }>;
    };
    const resuelto = await config;

    assert.equal(
      resuelto.admin?.components?.settingsMenu,
      undefined,
      "settingsMenu está configurado y el menú propio no lo pinta: ver src/components/admin/Nav",
    );
    assert.ok(
      !resuelto.folders,
      "las carpetas están activas y el menú propio no pinta su botón: ver src/components/admin/Nav",
    );
  });

  /*
   * Comprobación del propio guardián. La de arriba mira la configuración real,
   * así que si un día el criterio se escribiera al revés —o se comparara con el
   * valor equivocado— pasaría en verde igual. Esto fija qué debe considerarse
   * «configurado», con objetos inventados y sin cargar la config.
   */
  it("reconocería settingsMenu y las carpetas si se configuraran", () => {
    const conSettings = { admin: { components: { settingsMenu: ["/x"] } }, folders: undefined };
    const conCarpetas = { admin: { components: {} }, folders: { browseByFolder: true } };

    assert.notEqual(
      conSettings.admin.components.settingsMenu,
      undefined,
      "un settingsMenu configurado debe verse como configurado",
    );
    assert.ok(conCarpetas.folders, "unas carpetas activas deben verse como activas");
  });
});
