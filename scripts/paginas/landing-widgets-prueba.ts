/**
 * LANDING DE PRUEBA DE LOS WIDGETS (tanda 28, tarea 2), SOLO EN EL PREVIEW.
 *
 *   npm run preview:ejecutar -- payload run scripts/paginas/landing-widgets-prueba.ts crear|retirar
 *
 * - `crear`: la página `prueba-t28-landing`, PUBLICADA, con «PRUEBA T28 —» en el título:
 *   modo Código, SIN la cabecera ni el pie del sitio, con dos widgets aislados (una cuenta atrás y
 *   un carrusel con botón de pausa) colocados con `<pt-widget>`, y el formulario real
 *   (`<pt-formulario>`). Pasa por los ganchos de limpieza como cualquier guardado.
 * - `retirar`: la borra (con sus versiones) y comprueba que no queda.
 */
import { veredictoEntornoPreview } from "../../src/lib/preview/entornoPreview";

const modo = process.argv.find((a) => a === "crear" || a === "retirar");
if (!modo) throw new Error("Uso: crear | retirar");
if (process.env.ENTORNO_PREVIEW !== "1") {
  throw new Error("Solo con npm run preview:ejecutar (entorno del preview).");
}
const v = veredictoEntornoPreview({
  DATABASE_URI: process.env.DATABASE_URI,
  BLOB_READ_WRITE_TOKEN: process.env.BLOB_READ_WRITE_TOKEN,
  VERCEL_AUTOMATION_BYPASS_SECRET: process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
});
if (!v.valido) throw new Error(`No es el preview: ${v.motivo}`);

process.env.PAYLOAD_DISABLE_PUSH = "true";
process.env.PAYLOAD_SIN_GENERAR_TIPOS = "true";
const { default: config } = await import("../../src/payload.config");
const { getPayload } = await import("payload");
const payload = await getPayload({ config });

const SLUG = "prueba-t28-landing";
const MARCA = "PRUEBA T28 —";

const HTML = `<section class="portada">
  <p class="antetitulo">Campaña de diciembre</p>
  <h2>Feria de maquinaria usada</h2>
  <p>Precios especiales en excavadoras y retrocargadoras revisadas por nuestro taller.</p>
</section>
<section class="bloque">
  <h2>Faltan</h2>
  <pt-widget nombre="cuenta-atras"></pt-widget>
</section>
<section class="bloque">
  <h2>Algunas de las máquinas</h2>
  <pt-widget nombre="carrusel"></pt-widget>
</section>
<section class="bloque">
  <h2>Reserva tu cita</h2>
  <pt-formulario tipo="contacto" titulo="Reserva tu cita" boton="Quiero mi cita"></pt-formulario>
</section>`;

const CSS = `.portada { padding: 48px 24px; background: var(--color-fondo-seccion); text-align: center; }
.antetitulo { color: var(--color-marca); font-weight: 700; margin: 0 0 8px; }
.portada h2 { margin: 0 0 12px; }
.bloque { max-width: 960px; margin: 32px auto; padding: 0 16px; }
.bloque h2 { margin: 0 0 16px; }`;

/** Cuenta atrás hasta el 31 de diciembre, en días, horas, minutos y segundos. */
const CUENTA = {
  nombre: "cuenta-atras",
  titulo: "Cuenta atrás hasta el fin de la feria",
  altoInicial: 140,
  html: `<div class="cuenta" role="timer" aria-live="off">
  <div><span id="d">0</span><small>días</small></div>
  <div><span id="h">0</span><small>horas</small></div>
  <div><span id="m">0</span><small>minutos</small></div>
  <div><span id="s">0</span><small>segundos</small></div>
</div>`,
  css: `.cuenta { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.cuenta div { min-width: 0; padding: 16px 8px; border-radius: 12px; background: var(--color-fondo-seccion); text-align: center; }
.cuenta span { display: block; font-size: 32px; font-weight: 700; color: var(--color-marca); }
.cuenta small { color: var(--color-texto-suave); }`,
  js: `var fin = new Date(new Date().getFullYear(), 11, 31, 23, 59, 59).getTime();
function pintar() {
  var r = Math.max(0, fin - Date.now());
  document.getElementById("d").textContent = Math.floor(r / 864e5);
  document.getElementById("h").textContent = Math.floor(r / 36e5) % 24;
  document.getElementById("m").textContent = Math.floor(r / 6e4) % 60;
  document.getElementById("s").textContent = Math.floor(r / 1e3) % 60;
}
pintar(); setInterval(pintar, 1000);`,
};

/** Carrusel de texto con anterior, siguiente y pausa (WCAG 2.2.2: lo que se mueve solo, se pausa). */
const CARRUSEL = {
  nombre: "carrusel",
  titulo: "Carrusel de máquinas de la feria",
  altoInicial: 240,
  html: `<div class="carrusel" aria-roledescription="carrusel">
  <div class="diapositiva" aria-live="polite"><h3 id="t"></h3><p id="x"></p></div>
  <div class="controles">
    <button type="button" id="ant" aria-label="Anterior">‹</button>
    <button type="button" id="pausa">Pausar</button>
    <button type="button" id="sig" aria-label="Siguiente">›</button>
  </div>
</div>`,
  css: `.carrusel { padding: 16px; border-radius: 12px; background: var(--color-fondo-seccion); }
.diapositiva { min-height: 120px; }
.diapositiva h3 { margin: 0 0 8px; color: var(--color-texto-fuerte); }
.controles { display: flex; gap: 8px; flex-wrap: wrap; }
.controles button { min-width: 44px; min-height: 44px; padding: 8px 16px; border: 1px solid var(--color-texto); border-radius: var(--boton-radio); background: var(--color-fondo); color: var(--color-texto); font: inherit; cursor: pointer; }
.controles button:focus-visible { outline: 2px solid var(--color-marca); outline-offset: 2px; }`,
  js: `var d = [
  ["Excavadora de 20 t", "Revisada por el taller, con su ficha de inspección."],
  ["Retrocargadora", "Lista para trabajar, con garantía de la feria."],
  ["Minicargador", "Ideal para obra urbana y espacios reducidos."]
];
var i = 0, en = true, t = null;
function ver() { document.getElementById("t").textContent = d[i][0]; document.getElementById("x").textContent = d[i][1]; }
function mover(n) { i = (i + n + d.length) % d.length; ver(); }
function auto() { clearInterval(t); if (en) t = setInterval(function () { mover(1); }, 5000); }
document.getElementById("ant").onclick = function () { mover(-1); auto(); };
document.getElementById("sig").onclick = function () { mover(1); auto(); };
document.getElementById("pausa").onclick = function () {
  en = !en; this.textContent = en ? "Pausar" : "Reanudar"; auto();
};
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { en = false; document.getElementById("pausa").textContent = "Reanudar"; }
ver(); auto();`,
};

const buscar = async () =>
  (
    await payload.find({
      collection: "paginas",
      where: { slug: { equals: SLUG } },
      draft: true,
      depth: 0,
      limit: 5,
    })
  ).docs;

if (modo === "crear") {
  if ((await buscar()).length) throw new Error("Ya existe; `retirar` primero.");
  const p = await payload.create({
    collection: "paginas",
    data: {
      titulo: `${MARCA} Landing sin cabecera ni pie, con widgets`,
      slug: SLUG,
      construccion: "codigo",
      mostrarCabecera: false,
      mostrarPie: false,
      codigo: { mostrarTitulo: false, html: HTML, css: CSS },
      widgets: [CUENTA, CARRUSEL],
      _status: "published",
    },
  });
  console.log(
    `✓ /${p.slug}/ (id ${p.id}, ${p._status}) · widgets: ${(p.widgets ?? []).map((w) => w.nombre).join(", ")}` +
      (p.codigo?.avisos ? ` · avisos: ${p.codigo.avisos}` : " · sin avisos"),
  );
} else {
  for (const d of await buscar()) {
    await payload.delete({ collection: "paginas", id: d.id });
    console.log(`✓ borrada /${d.slug}/ (id ${d.id})`);
  }
  const quedan = await buscar();
  if (quedan.length) throw new Error(`Quedan ${quedan.length}.`);
  console.log("✓ no queda ninguna.");
}
