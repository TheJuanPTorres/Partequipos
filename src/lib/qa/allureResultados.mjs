/**
 * RESULTADOS EN EL FORMATO DE ALLURE (`allure-results`), sin dependencias.
 *
 * La suite de aceptación (`scripts/aceptacion/`) usa un ejecutor propio: no hay `@playwright/test`
 * ni adaptador de Allure en `package.json`. Aquí está lo PURO: de lo que pasó en un flujo al objeto
 * que Allure Report 3 lee (`<uuid>-result.json`). Lo convierte en informe
 * `npx allure@3.33.0 generate`.
 *
 * Es JavaScript con tipos en JSDoc para que lo usen los `.mjs` que se lanzan con `node`.
 */
import { createHash } from "node:crypto";

/** Un fallo de comprobación (lo esperado no se cumplió), distinto de un error del propio script. */
export class FalloDeComprobacion extends Error {
  constructor(mensaje) {
    super(mensaje);
    this.name = "FalloDeComprobacion";
  }
}

/** Un flujo que no se pudo ejecutar aquí (p. ej. sin cuenta del panel): ni pasa ni falla. */
export class FlujoOmitido extends Error {
  constructor(motivo) {
    super(motivo);
    this.name = "FlujoOmitido";
  }
}

/**
 * El estado de Allure según cómo terminó: sin error, `passed`; una comprobación incumplida,
 * `failed`; omitido, `skipped`; cualquier otro error (selector que no existe, red), `broken`.
 * @param {unknown} error
 * @returns {"passed" | "failed" | "broken" | "skipped"}
 */
export function estadoDe(error) {
  if (!error) return "passed";
  if (error instanceof FlujoOmitido) return "skipped";
  if (error instanceof FalloDeComprobacion) return "failed";
  return "broken";
}

const huella = (texto) => createHash("md5").update(texto).digest("hex");

/**
 * Quita de un texto lo que no puede acabar en un informe: el secreto de derivación si se coló en
 * un mensaje de error.
 * @param {string} texto
 * @param {string[]} secretos
 */
export function sinSecretos(texto, secretos = []) {
  let limpio = String(texto);
  for (const s of secretos) if (s) limpio = limpio.split(s).join("[oculto]");
  return limpio;
}

/**
 * @typedef {{ nombre: string, inicio: number, fin: number, error?: unknown }} Paso
 * @typedef {{ nombre: string, fichero: string, tipo: string }} Adjunto
 */

/**
 * El `result.json` de un flujo.
 * @param {{
 *   uuid: string, id: string, nombre: string, grupo: string, descripcion?: string,
 *   inicio: number, fin: number, pasos: Paso[], adjuntos: Adjunto[],
 *   parametros?: Record<string, string>, error?: unknown, secretos?: string[],
 * }} dato
 */
export function resultadoAllure(dato) {
  const estado = estadoDe(dato.error);
  const mensaje = (e) => sinSecretos(e instanceof Error ? e.message : String(e), dato.secretos);
  return {
    uuid: dato.uuid,
    // Mismo flujo en dos corridas = misma historia en el informe.
    historyId: huella(dato.id),
    testCaseId: huella(dato.id),
    fullName: `aceptacion.${dato.grupo}.${dato.id}`,
    name: `${dato.id} · ${dato.nombre}`,
    description: dato.descripcion ?? "",
    status: estado,
    stage: "finished",
    start: dato.inicio,
    stop: dato.fin,
    ...(dato.error ? { statusDetails: { message: mensaje(dato.error) } } : {}),
    labels: [
      { name: "parentSuite", value: "Suite de aceptación" },
      { name: "suite", value: dato.grupo },
      { name: "feature", value: dato.grupo },
      { name: "tag", value: dato.id },
      { name: "framework", value: "ejecutor propio" },
      { name: "language", value: "javascript" },
    ],
    parameters: Object.entries(dato.parametros ?? {}).map(([name, value]) => ({ name, value })),
    steps: dato.pasos.map((p) => ({
      name: p.nombre,
      status: estadoDe(p.error),
      stage: "finished",
      start: p.inicio,
      stop: p.fin,
      ...(p.error ? { statusDetails: { message: mensaje(p.error) } } : {}),
      steps: [],
      attachments: [],
      parameters: [],
    })),
    attachments: dato.adjuntos.map((a) => ({ name: a.nombre, source: a.fichero, type: a.tipo })),
    links: [],
  };
}

/**
 * `environment.properties`: lo que Allure pinta como entorno de la corrida.
 * @param {Record<string, string>} entorno
 */
export function propiedadesDeEntorno(entorno) {
  return Object.entries(entorno)
    .map(
      ([clave, valor]) =>
        `${clave.replace(/[\s=:]/g, "_")}=${String(valor).replace(/[\r\n]+/g, " ")}`,
    )
    .join("\n")
    .concat("\n");
}

/**
 * El resumen de una corrida, para el documento.
 * @param {{ status: string }[]} resultados
 */
export function resumenDe(resultados) {
  const cuenta = { passed: 0, failed: 0, broken: 0, skipped: 0 };
  for (const r of resultados) if (r.status in cuenta) cuenta[r.status] += 1;
  return { total: resultados.length, ...cuenta, codigo: cuenta.failed + cuenta.broken > 0 ? 1 : 0 };
}
