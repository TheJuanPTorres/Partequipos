/**
 * GUARDADO EN ORDEN DE UNA PREFERENCIA (tanda 30 T3, pasada de C del 2026-12-04).
 *
 * `setPreference` de Payload manda un POST por cambio, sin esperar al anterior. Plegar y desplegar
 * el menú rápido lanza dos POST a la misma clave que el servidor puede procesar en otro orden (dos
 * lambdas), o que una recarga corta: medido, «plegada» no se conservaba al recargar una de cada dos
 * veces. Aquí, por clave, como mucho UN envío en vuelo; lo que llega mientras tanto se guarda y,
 * al terminar, se manda solo el ÚLTIMO valor. Así gana siempre el último cambio.
 */
export function crearGuardadoEnOrden(enviar: (clave: string, valor: unknown) => Promise<unknown>) {
  const enVuelo = new Set<string>();
  const pendiente = new Map<string, unknown>();

  const lanzar = (clave: string, valor: unknown): Promise<void> => {
    enVuelo.add(clave);
    return enviar(clave, valor)
      .catch(() => undefined)
      .then(() => {
        enVuelo.delete(clave);
        if (pendiente.has(clave)) {
          const siguiente = pendiente.get(clave);
          pendiente.delete(clave);
          return lanzar(clave, siguiente);
        }
      });
  };

  return (clave: string, valor: unknown): void => {
    if (enVuelo.has(clave)) {
      pendiente.set(clave, valor);
      return;
    }
    void lanzar(clave, valor);
  };
}
