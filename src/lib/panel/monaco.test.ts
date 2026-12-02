import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import { CARPETA_MONACO, MONACO_VERSION, RUTA_MONACO } from "./monaco";

/*
 * GUARDARRAÍL DE MONACO (2026-12-02). Los editores `code` y `json` del panel se quedaban vacíos
 * en el sitio publicado porque el cargador pedía Monaco a `cdn.jsdelivr.net` y la CSP aplicada lo
 * bloquea. Ahora se sirve desde `public/panel-monaco/<versión>/vs` (ver `monaco.ts`).
 */

const raiz = process.cwd();
const leer = (p: string) => fs.readFileSync(path.join(raiz, p), "utf8");
const json = (p: string) => JSON.parse(leer(p)) as Record<string, Record<string, string>>;

describe("Monaco del panel desde nuestro origen", () => {
  it("la versión es exacta e igual en package.json, en node_modules y en monaco.ts", () => {
    assert.equal(json("package.json").dependencies!["monaco-editor"], MONACO_VERSION);
    assert.equal(json("node_modules/monaco-editor/package.json").version, MONACO_VERSION);
  });

  it("es la versión que el cargador de Payload pediría al CDN", () => {
    // Si una actualización de Payload trae otro cargador que espera otra versión, esto falla:
    // hay que subir `monaco-editor` (exacta) y `MONACO_VERSION` a la que diga aquí.
    const config = leer("node_modules/@monaco-editor/loader/lib/es/config/index.js");
    const esperada = /monaco-editor@([\d.]+)\/min\/vs/.exec(config)?.[1];
    assert.equal(esperada, MONACO_VERSION);
  });

  it("@monaco-editor/react es la misma que usa Payload (un solo cargador)", () => {
    const deUi = json("node_modules/@payloadcms/ui/package.json").dependencies![
      "@monaco-editor/react"
    ];
    assert.equal(json("package.json").dependencies!["@monaco-editor/react"], deUi);
  });

  it("el proveedor del panel apunta el cargador a la ruta propia y está registrado", () => {
    const proveedor = leer("src/components/admin/MonacoLocal.tsx");
    assert.match(proveedor, /loader\.config\(\{ paths: \{ vs: RUTA_MONACO \} \}\)/);
    assert.match(leer("src/payload.config.ts"), /"\/components\/admin\/MonacoLocal"/);
    assert.match(
      leer("src/app/(payload)/admin/importMap.js"),
      /"\/components\/admin\/MonacoLocal#default"/,
    );
    assert.equal(RUTA_MONACO, `/${CARPETA_MONACO}/${MONACO_VERSION}/vs`);
  });

  it("los ficheros se copian en build y dev, y no entran en git", () => {
    const scripts = json("package.json").scripts!;
    assert.match(scripts.build!, /^node scripts\/monaco\/copiar\.mjs && next build/);
    assert.match(scripts.dev!, /^node scripts\/monaco\/copiar\.mjs && next dev/);
    assert.match(leer(".gitignore"), new RegExp(`^/public/${CARPETA_MONACO}/$`, "m"));
  });

  it("ningún código propio pide Monaco a un CDN", () => {
    const enSrc = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory()
          ? enSrc(p)
          : /\.(tsx?|mjs)$/.test(e.name) && !e.name.endsWith(".test.ts")
            ? [p]
            : [];
      });
    const conCdn = enSrc(path.join(raiz, "src")).filter((p) =>
      /https?:\/\/(cdn\.jsdelivr\.net|unpkg\.com)/.test(fs.readFileSync(p, "utf8")),
    );
    assert.deepEqual(conCdn, []);
  });
});
