/**
 * Comprobación por efecto del cierre de la descarga remota (CLAUDE.md §10.32), para repetir tras
 * cada actualización de Payload. SIN SESIÓN y sin crear nada: un POST anónimo sin fichero y con
 * una dirección externa a las colecciones de subida de un PREVIEW.
 *
 *   npm run preview:ejecutar -- node scripts/qa/cierre-descarga-remota.mjs <preview>
 *
 * - 400: el servidor rechaza la dirección externa antes de descargar nada. Es lo esperado.
 * - 403: el rechazo ya no llega antes que el control de acceso. El cierre puede haber quedado
 *   sin efecto: revisar el orden de las operaciones de Payload.
 * - Cualquier otro código: revisar.
 *
 * Anónimo, no puede crear nada en ningún caso. Sale con 1 si alguna colección no da 400.
 */
import { fetchAlPreview, origenDePreview } from "../../src/lib/preview/derivacion.mjs";

const origen = origenDePreview(process.argv.slice(2).find((a) => a.startsWith("https://")) ?? "");
if (!origen) {
  console.error("✗ Indica la URL de un preview del proyecto.");
  process.exit(1);
}
const secreto = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
if (!secreto) {
  console.error("✗ Falta el secreto de derivación en el entorno del preview.");
  process.exit(1);
}

let mal = 0;
for (const coleccion of ["media", "videos", "documentos", "animaciones", "fuentes"]) {
  const r = await fetchAlPreview(`${origen}/api/${coleccion}/`, origen, secreto, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ filename: "x.png", url: "https://example.com/" }),
    signal: AbortSignal.timeout(45000),
  });
  let mensaje = "";
  try {
    const cuerpo = await r.json();
    mensaje = String(cuerpo?.errors?.[0]?.message ?? cuerpo?.message ?? "").slice(0, 140);
  } catch {
    mensaje = "(respuesta sin JSON)";
  }
  const ok = r.status === 400;
  if (!ok) mal++;
  process.stdout.write(`${ok ? "✓" : "✗"} ${coleccion}: HTTP ${r.status} · ${mensaje}\n`);
}
if (mal > 0) process.exitCode = 1;
