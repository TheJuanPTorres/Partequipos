/**
 * LAS «PISTAS DE CLIENTE» DEL TEMA, SOLO EN EL PANEL (2026-11-28, medición de velocidad).
 *
 * `withPayload` (Payload 3.89) añade a TODAS las rutas (`/:path*`) tres cabeceras para saber, ya en
 * el servidor, si el navegador prefiere el tema oscuro y pintar el panel con él desde el principio:
 *
 *   Accept-CH: Sec-CH-Prefers-Color-Scheme
 *   Critical-CH: Sec-CH-Prefers-Color-Scheme
 *   Vary: Sec-CH-Prefers-Color-Scheme
 *
 * `Critical-CH` le dice a Chrome que, si no mandó esa pista, REPITA la petición del documento con
 * ella. En la primera visita de cada visitante, cada página del sitio público se pedía dos veces:
 * Lighthouse lo cuenta como una redirección de la URL a sí misma (unos 0,9 s en móvil con la red
 * simulada), y retrasa el FCP y el LCP de todo el sitio. El sitio público no usa esa pista: no
 * tiene modo oscuro (CLAUDE.md §10.14).
 *
 * Aquí se dejan esas cabeceras solo donde sirven, en `/admin`. Lo demás que traiga la misma regla
 * (hoy, `X-Powered-By`) se queda donde estaba.
 *
 * DEPENDE DE CÓMO LO ESCRIBE PAYLOAD: lo vigila `pistasDelPanel.test.ts` con el `withPayload` real
 * (si una actualización cambia la forma, falla).
 */

export type ReglaDeCabeceras = {
  source: string;
  headers: { key: string; value: string }[];
};

const PISTA = /sec-ch-prefers-color-scheme/i;
const CLAVES = new Set(["accept-ch", "critical-ch"]);

/** ¿Es una de las cabeceras del tema? `Vary` solo cuenta si varía por esa pista. */
function esDelTema(cabecera: { key: string; value: string }): boolean {
  const clave = cabecera.key.toLowerCase();
  if (CLAVES.has(clave)) return PISTA.test(cabecera.value);
  return clave === "vary" && PISTA.test(cabecera.value);
}

/** Dónde sí hacen falta: el panel (con `trailingSlash`, `/admin/` y todo lo que cuelga). */
export const RUTAS_DEL_PANEL = "/admin/:path*";

export function pistasSoloEnElPanel<T extends ReglaDeCabeceras>(
  reglas: T[],
): (T | ReglaDeCabeceras)[] {
  const salida: (T | ReglaDeCabeceras)[] = [];
  for (const regla of reglas) {
    const delTema = regla.headers.filter(esDelTema);
    if (delTema.length === 0) {
      salida.push(regla);
      continue;
    }
    const resto = regla.headers.filter((c) => !esDelTema(c));
    if (resto.length > 0) salida.push({ ...regla, headers: resto });
    salida.push({ source: RUTAS_DEL_PANEL, headers: delTema });
  }
  return salida;
}
