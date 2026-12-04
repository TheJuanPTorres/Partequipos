import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { ALMACEN_EN_USO, PROVEEDORES } from "./almacenamiento";

const config = readFileSync(path.join(process.cwd(), "src/payload.config.ts"), "utf8");

/** Paquetes de almacenamiento que importa la config. */
function paquetesDeLaConfig(fuente: string): string[] {
  const conocidos = Object.values(PROVEEDORES).map((p) => p.paquete);
  return conocidos.filter((p) => fuente.includes(`from "${p}"`) || fuente.includes(`from '${p}'`));
}

describe("almacén de archivos de «Acerca del sitio»", () => {
  it("es el que conecta payload.config.ts", () => {
    assert.deepEqual(paquetesDeLaConfig(config), [ALMACEN_EN_USO.paquete]);
  });

  it("la comprobación falla si la config usa otro proveedor", () => {
    const conR2 = config.replace(
      'from "@payloadcms/storage-vercel-blob"',
      'from "@payloadcms/storage-s3"',
    );
    assert.notDeepEqual(paquetesDeLaConfig(conR2), [ALMACEN_EN_USO.paquete]);
  });
});
