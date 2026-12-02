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

  it("el campo propio carga Monaco con NUESTRO cargador y nuestra ruta antes de pintar el de Payload", () => {
    const campo = leer("src/components/admin/codigo/CampoMonaco.tsx");
    assert.match(campo, /import \{ loader \} from "@monaco-editor\/react"/);
    assert.match(
      campo,
      /loader\.config\(\{ paths: \{ vs: RUTA_MONACO \} \}\);\s*cargando = loader\.init\(\)/,
    );
    // El campo de Payload solo se pinta cuando Monaco ya está cargado.
    assert.match(campo, /if \(estado === "listo"\) return <CodeField \{\.\.\.props\} \/>;/);
    assert.match(campo, /if \(estado === "listo"\) return <JSONField \{\.\.\.props\} \/>;/);
    const mapa = leer("src/app/(payload)/admin/importMap.js");
    assert.match(mapa, /"\/components\/admin\/codigo\/CampoMonaco#CampoCodigo"/);
    assert.match(mapa, /"\/components\/admin\/codigo\/CampoMonaco#CampoJson"/);
    assert.equal(RUTA_MONACO, `/${CARPETA_MONACO}/${MONACO_VERSION}/vs`);
  });

  it("la copia del cargador que Payload lleva dentro usa window.monaco si ya existe (si no, este arreglo no sirve)", () => {
    // `@payloadcms/ui` empaqueta su propia copia de `@monaco-editor/loader`, con el CDN escrito:
    // configurar la nuestra no la toca. Lo que funciona es que, si `window.monaco.editor` ya
    // existe al iniciarse, no pide nada. Si una actualización quita ese atajo, esto falla.
    const dir = path.join(raiz, "node_modules/@payloadcms/ui/dist/exports/client");
    const conCdn = fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".js"))
      .map((f) => fs.readFileSync(path.join(dir, f), "utf8"))
      .filter((t) => t.includes("cdn.jsdelivr.net/npm/monaco-editor@"));
    assert.ok(conCdn.length >= 1, "no se encontró el cargador empaquetado de Payload");
    for (const t of conCdn) assert.match(t, /window\.monaco&&window\.monaco\.editor\)return/);
  });

  it("todo campo code o json visible del panel usa el campo propio", () => {
    const dirs = ["src/collections", "src/globals", "src/lib/fields"];
    const ficheros = (d: string): string[] =>
      fs
        .readdirSync(path.join(raiz, d), { withFileTypes: true })
        .flatMap((e) =>
          e.isDirectory()
            ? ficheros(path.join(d, e.name))
            : /\.ts$/.test(e.name) && !e.name.endsWith(".test.ts")
              ? [path.join(d, e.name)]
              : [],
        );
    const SALTO = String.fromCharCode(10);
    const sinCampo: string[] = [];
    for (const f of dirs.flatMap(ficheros)) {
      const texto = leer(f);
      for (const m of texto.matchAll(/type: "(code|json)"/g)) {
        // El bloque del campo: hasta la siguiente definición de campo (`name:`) o 25 líneas.
        const resto = texto.slice(m.index).split(SALTO).slice(1, 25);
        const fin = resto.findIndex((l) => /^\s*name: "/.test(l));
        const cuerpo = (fin === -1 ? resto : resto.slice(0, fin)).join(SALTO);
        if (!/CAMPO_CODIGO|CAMPO_JSON|hidden: true/.test(cuerpo))
          sinCampo.push(`${f}:${texto.slice(0, m.index).split(SALTO).length}`);
      }
    }
    assert.deepEqual(sinCampo, []);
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
