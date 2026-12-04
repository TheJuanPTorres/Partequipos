/**
 * AVISOS DEL PANEL APILADOS (tanda 30, T2; 2026-12-03).
 *
 * Payload pinta sus avisos con Sonner (`@payloadcms/ui` → `ToastContainer`). Sonner hace dos cosas que
 * no queremos:
 *  - en «abajo a la derecha» el aviso NUEVO sale abajo y empuja a los viejos hacia arriba, y sin
 *    `expand` se superponen;
 *  - con más de `limit` avisos oculta los MÁS VIEJOS, y sus temporizadores siguen corriendo.
 *
 * Lo que pide JP: el primero abajo y los nuevos encima; se van en orden de llegada desde abajo; como
 * mucho 5 a la vez y el sexto ESPERA en cola (sin contar tiempo) hasta que se va uno. Esta es la
 * lógica pura; el componente es `src/components/admin/avisos/PilaAvisos.tsx`.
 */

/** Tope de Payload por defecto (`admin.toast.limit`). */
export const LIMITE_AVISOS = 5;
/** Duración base de un aviso (la de Payload por defecto). */
export const DURACION_BASE_MS = 4000;
/**
 * Duración con la que llega a Sonner TODO aviso: el `Toaster` de Payload sigue montado (oculto) y
 * cerraría cada aviso a los 4 s con `toast.dismiss`, también los que están en cola. 24 h: por
 * debajo del máximo de `setTimeout` (2^31 − 1 ms), que con más se dispara al instante.
 */
export const DURACION_SONNER_MS = 24 * 60 * 60 * 1000;
/** Duración de la animación de entrada y salida (150–250 ms). */
export const ANIMACION_MS = 200;

export type TipoAviso =
  "success" | "error" | "warning" | "info" | "loading" | "normal" | "action" | "default";

/**
 * Cuánto dura un aviso en pantalla. Los errores el doble (hay que leerlos y a veces copiar el texto)
 * y las advertencias una vez y media. Una duración pedida por quien lanza el aviso manda. Los de
 * «cargando» y los de duración infinita no se cierran solos.
 */
export function duracionDe(tipo: TipoAviso | undefined, pedida?: number, base = DURACION_BASE_MS) {
  if (tipo === "loading") return Infinity;
  if (pedida !== undefined && pedida !== null) {
    if (pedida === Infinity) return Infinity;
    if (Number.isFinite(pedida) && pedida > 0) return pedida;
  }
  if (tipo === "error") return Math.max(base * 2, 8000);
  if (tipo === "warning") return Math.round(base * 1.5);
  return base;
}

/**
 * Reparte los avisos (en ORDEN DE LLEGADA, el más viejo primero) entre los que se ven y los que
 * esperan. Se ven los `limite` más viejos: un aviso nuevo nunca echa a uno que ya se lee.
 */
export function repartir<T>(enOrdenDeLlegada: readonly T[], limite = LIMITE_AVISOS) {
  const n = Math.max(1, Math.floor(limite));
  return {
    visibles: enOrdenDeLlegada.slice(0, n),
    enEspera: enOrdenDeLlegada.slice(n),
  };
}

/**
 * Lo que queda de un temporizador tras una pausa: el tiempo que quedaba menos lo que corrió desde
 * que se reanudó. Nunca negativo.
 */
export function restante(quedaba: number, reanudadoEn: number, ahora: number) {
  if (quedaba === Infinity) return Infinity;
  return Math.max(0, quedaba - Math.max(0, ahora - reanudadoEn));
}

/**
 * Margen inferior de la pila para no tapar los botones de guardar del formulario: si alguno está en
 * la mitad de abajo de la ventana (los controles del documento en móvil), la pila sube por encima.
 * `botones` son los rectángulos de los botones visibles; `alto` el alto de la ventana.
 */
export function margenInferior(
  botones: readonly { top: number; bottom: number; height: number }[],
  alto: number,
  base: number,
  separacion = 8,
) {
  let margen = base;
  for (const b of botones) {
    if (b.height <= 0 || b.bottom <= 0 || b.top >= alto) continue;
    if (b.top < alto / 2) continue;
    margen = Math.max(margen, alto - b.top + separacion);
  }
  return Math.round(margen);
}

/**
 * Prepara las opciones de un aviso antes de llegar a Sonner: guarda la duración pedida en
 * `pqDuracion` (la lee la pila) y le da a Sonner la larga, para que su `Toaster` oculto no lo
 * cierre. Infinito se queda infinito.
 */
export function opcionesParaSonner(opciones: unknown): Record<string, unknown> {
  const o =
    opciones && typeof opciones === "object" ? { ...(opciones as Record<string, unknown>) } : {};
  const pedida = o.duration;
  if (typeof pedida === "number") o.pqDuracion = pedida;
  o.duration = pedida === Infinity ? Infinity : DURACION_SONNER_MS;
  return o;
}
