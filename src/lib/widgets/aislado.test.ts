import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  acotarAlto,
  ALTO_MAXIMO,
  ALTO_MINIMO,
  altoDeMensaje,
  cabecerasWidget,
  documentoWidget,
  ESTILO_BASE,
  escaparDentroDe,
  MENSAJE_ALTO,
  nombreWidgetValido,
  origenAlmacen,
  politicaWidget,
  rutaWidget,
  SANDBOX_WIDGET,
} from "./aislado";

/*
 * GUARDARRAÍL DE LOS WIDGETS AISLADOS (tanda 28, tarea 2). Fija el CONTRATO del aislamiento: el
 * sandbox exacto del iframe, la CSP exacta de la ruta, el mensaje del alto y el documento. Lo que
 * solo se ve en un navegador (que el widget no lee la cookie, no llama a la API con sesión, no
 * navega la ventana principal, no abre ventanas ni carga nada externo) lo prueba
 * `scripts/qa/widgets-aislamiento.ts`, que usa estas mismas funciones.
 */

const raiz = process.cwd();
const leer = (p: string) => fs.readFileSync(path.join(raiz, p), "utf8");
/** El código sin comentarios: los comentarios pueden nombrar lo que el código no usa. */
const sinComentarios = (t: string) =>
  t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const ALMACEN = "https://abc123.public.blob.vercel-storage.com";

describe("widgets aislados: el iframe", () => {
  it("el sandbox es EXACTAMENTE allow-scripts (sin same-origin, top-navigation, popups, forms ni modals)", () => {
    assert.equal(SANDBOX_WIDGET, "allow-scripts");
  });

  it("el componente usa ese sandbox, lazy, title y sin referrer, y no añade permisos", () => {
    const c = sinComentarios(leer("src/components/html/WidgetAislado.tsx"));
    assert.match(c, /sandbox=\{SANDBOX_WIDGET\}/);
    assert.match(c, /loading="lazy"/);
    assert.match(c, /title=\{titulo\}/);
    assert.match(c, /referrerPolicy="no-referrer"/);
    assert.doesNotMatch(
      c,
      /allow-same-origin|allow-top-navigation|allow-popups|allow-forms|allow-modals|\ballow=/,
    );
    assert.doesNotMatch(c, /srcDoc|srcdoc/);
  });

  it("ningún otro fichero de src pinta un iframe con sandbox más permisivo", () => {
    const enSrc = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) return enSrc(p);
        return /\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name) ? [p] : [];
      });
    const con = enSrc(path.join(raiz, "src")).filter((p) =>
      /allow-same-origin/.test(sinComentarios(fs.readFileSync(p, "utf8"))),
    );
    assert.deepEqual(con, []);
  });
});

describe("widgets aislados: la ruta", () => {
  it("CSP propia exacta, con sandbox también en la cabecera", () => {
    assert.equal(
      politicaWidget(ALMACEN),
      [
        "sandbox allow-scripts",
        "default-src 'none'",
        "script-src 'unsafe-inline'",
        "style-src 'unsafe-inline'",
        `img-src ${ALMACEN}`,
        `media-src ${ALMACEN}`,
        "connect-src 'none'",
        "form-action 'none'",
        "base-uri 'none'",
        "frame-ancestors 'self'",
      ].join("; "),
    );
  });

  it("sin almacén conocido, ni imágenes ni vídeos", () => {
    assert.match(politicaWidget(null), /img-src 'none'; media-src 'none'/);
    assert.equal(origenAlmacen(null), null);
    assert.equal(origenAlmacen("abc.evil.com/"), null);
    assert.equal(origenAlmacen("abc123"), ALMACEN);
  });

  it("noindex, nosniff, sin referrer y HTML", () => {
    const c = cabecerasWidget(ALMACEN);
    assert.equal(c["X-Robots-Tag"], "noindex, nofollow, noarchive");
    assert.equal(c["X-Content-Type-Options"], "nosniff");
    assert.equal(c["Referrer-Policy"], "no-referrer");
    assert.equal(c["Content-Type"], "text/html; charset=utf-8");
    assert.equal(c["Content-Security-Policy"], politicaWidget(ALMACEN));
  });

  it("la ruta usa estas cabeceras también en el 404 y solo widgets publicados", () => {
    const r = leer("src/app/(site)/widget/[...ruta]/route.ts");
    assert.equal((r.match(/cabecerasWidget\(almacen\)/g) ?? []).length, 2);
    assert.match(leer("src/lib/queries/getWidget.ts"), /soloPublicado\(/);
  });

  it("la dirección del widget lleva la de la página, nunca su id", () => {
    assert.equal(
      rutaWidget("campana/landing", "cuenta-atras"),
      "/widget/campana/landing/cuenta-atras/",
    );
  });
});

describe("widgets aislados: el mensaje del alto", () => {
  const bueno = { origin: "null", data: { tipo: MENSAJE_ALTO, alto: 480 }, esDeSuIframe: true };

  it("acepta el mensaje de su iframe, con origen opaco y la forma exacta", () => {
    assert.equal(altoDeMensaje(bueno), 480);
  });

  it("rechaza otro iframe, otro origen (también el del sitio) y otra forma", () => {
    assert.equal(altoDeMensaje({ ...bueno, esDeSuIframe: false }), null);
    assert.equal(altoDeMensaje({ ...bueno, origin: "https://partequipos.com" }), null);
    assert.equal(altoDeMensaje({ ...bueno, origin: "https://evil.example" }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: "otro", alto: 480 } }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: MENSAJE_ALTO, alto: 480, x: 1 } }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: MENSAJE_ALTO, alto: "480" } }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: MENSAJE_ALTO, alto: Number.NaN } }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: [MENSAJE_ALTO, 480] }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: "480" }), null);
    assert.equal(altoDeMensaje({ ...bueno, data: null }), null);
  });

  it("acota el alto", () => {
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: MENSAJE_ALTO, alto: 1e9 } }), ALTO_MAXIMO);
    assert.equal(altoDeMensaje({ ...bueno, data: { tipo: MENSAJE_ALTO, alto: -5 } }), ALTO_MINIMO);
    assert.equal(acotarAlto(Infinity), null);
    assert.equal(acotarAlto(100.6), 101);
  });
});

describe("widgets aislados: el documento", () => {
  const w = {
    nombre: "cuenta-atras",
    titulo: 'Cuenta atrás "<b>"',
    html: "<p id=x>Hola</p>",
    css: "p{color:red}</style><script>alert(1)</script>",
    js: "var s='</script><img src=x onerror=alert(1)>';<!--",
  };
  const doc = documentoWidget(w, "https://partequipos.com");

  it("el CSS y el JS no pueden cerrar su etiqueta", () => {
    assert.equal((doc.match(/<\/style>/gi) ?? []).length, 2);
    const soloJs = documentoWidget({ ...w, css: "" }, "https://partequipos.com");
    assert.equal((soloJs.match(/<\/script>/gi) ?? []).length, 2);
    assert.equal(escaparDentroDe("script", "a</SCRIPT>b"), "a<\\/SCRIPT>b");
  });

  it("el título va escapado, con noindex y lang", () => {
    assert.match(doc, /<title>Cuenta atrás &#34;&#60;b&#62;&#34;<\/title>/);
    assert.match(doc, /<meta name="robots" content="noindex, nofollow">/);
    assert.match(doc, /<html lang="es">/);
  });

  it("el alto se envía SOLO al origen del sitio, antes del JS del editor", () => {
    assert.match(
      doc,
      /parent\.postMessage\(\{tipo:"pt-widget-alto",alto:h\},"https:\/\/partequipos\.com"\)/,
    );
    assert.ok(doc.indexOf("pt-widget-alto") < doc.indexOf("var s="));
    assert.doesNotMatch(doc, /postMessage\([^)]*,\s*"\*"\)/);
  });

  it("nada externo en lo que añade la web", () => {
    const sinEditor = documentoWidget(
      { ...w, html: "", css: "", js: "" },
      "https://partequipos.com",
    );
    const urls = sinEditor.match(/https?:\/\/[^\s"')]+/g) ?? [];
    assert.deepEqual(urls, ["https://partequipos.com"]);
  });

  it("los colores son los del sitio (`@theme` de globals.css)", () => {
    const css = leer("src/app/(site)/globals.css");
    for (const [, nombre, valor] of ESTILO_BASE.matchAll(/(--color-[a-z-]+):(#[0-9a-f]+)/g)) {
      assert.match(css, new RegExp(`${nombre}: ${valor};`), nombre);
    }
  });

  it("nombres de widget", () => {
    assert.ok(nombreWidgetValido("cuenta-atras"));
    assert.ok(nombreWidgetValido("c1"));
    for (const n of ["", "-a", "A", "a b", "a/b", "a".repeat(41), 3])
      assert.equal(nombreWidgetValido(n), false, String(n));
  });
});
