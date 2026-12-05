import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { pathToFileURL } from "node:url";

import { cargarManual, type Manual } from "./manual";
import type { Bloque } from "./markdown";

/**
 * GUARDARRAÍL DE LA AYUDA DEL PANEL (tanda 31, T7). Sobre el manual REAL de `docs/entregables/`:
 * cada colección y global del panel tiene su apartado (`<!-- ayuda: slug -->`), o está en
 * `SIN_APARTADO` con su motivo; ningún comentario de ayuda nombra un slug que no existe; y
 * ningún resto de marcado (`<!--`, `**`) llega al panel.
 */
const SIN_APARTADO: Record<string, string> = {};

async function slugsDe(carpeta: string, clave: "fields"): Promise<string[]> {
  const dir = path.join(process.cwd(), carpeta);
  const slugs: string[] = [];
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".ts") && !x.endsWith(".test.ts"))) {
    const modulo: Record<string, unknown> = await import(pathToFileURL(path.join(dir, f)).href);
    for (const e of Object.values(modulo)) {
      if (e && typeof e === "object" && "slug" in e && clave in e) {
        slugs.push(String((e as { slug: unknown }).slug));
      }
    }
  }
  return [...new Set(slugs)];
}

function restosDeMarcado(bloques: Bloque[]): string[] {
  const texto = JSON.stringify(bloques);
  return ["<!--", "-->", '"**', '**"'].filter((r) => texto.includes(r));
}

describe("la Ayuda del panel y el manual", () => {
  let manual: Manual | null = null;

  it("el manual se lee de docs/entregables", async () => {
    manual = await cargarManual();
    assert.ok(manual, "no se pudo leer docs/entregables/documentos.json o sus capítulos");
    assert.ok(manual.capitulos.length > 10);
  });

  it("cada colección y global tiene su apartado", async () => {
    assert.ok(manual);
    const todos = [
      ...(await slugsDe("src/collections", "fields")),
      ...(await slugsDe("src/globals", "fields")),
    ];
    const faltan = todos.filter((s) => !manual?.ayuda[s] && !(s in SIN_APARTADO));
    assert.deepEqual(faltan, [], `sin «<!-- ayuda: … -->» en el manual: ${faltan.join(", ")}`);
  });

  it("ningún comentario de ayuda nombra un slug que no existe", async () => {
    assert.ok(manual);
    const todos = new Set([
      ...(await slugsDe("src/collections", "fields")),
      ...(await slugsDe("src/globals", "fields")),
    ]);
    const sobran = Object.keys(manual.ayuda).filter((s) => !todos.has(s));
    assert.deepEqual(sobran, []);
  });

  it("ningún resto de marcado en lo que se pinta", () => {
    assert.ok(manual);
    for (const c of manual.capitulos) {
      assert.deepEqual(restosDeMarcado(c.bloques), [], c.id);
    }
  });
});
