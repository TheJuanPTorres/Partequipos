/**
 * ALMACÉN DE LOS AVISOS EMERGENTES DEL PANEL (tanda 30, T2).
 *
 * POR QUÉ: `@payloadcms/ui` lleva Sonner METIDO en su propio paquete (una copia aparte de
 * `node_modules/sonner`), así que no se pueden leer sus avisos desde fuera. Comprobado en el
 * preview: con `useSonner` la pila no veía ninguno. Lo que sí es común es el objeto `toast` que
 * exporta `@payloadcms/ui`, que es el que usa Payload por dentro: `TraducirAvisos` sustituye sus
 * métodos (`success`, `error`, `warning`, `info`, `message`, `loading`, `promise`, `dismiss`) por
 * los de este almacén, y `PilaAvisos` lo pinta. Payload 3.89 solo usa esos (leído en su código:
 * `toast.promise` al enviar un formulario y los cuatro tipos); ninguna llamada a `toast(...)` suelta.
 *
 * Sin React: se prueba con `node:test`.
 */

export type TipoDeAviso = "success" | "error" | "warning" | "info" | "loading" | "default";

export type Contenido = unknown;

export type Aviso = {
  id: string | number;
  tipo: TipoDeAviso;
  titulo: Contenido;
  descripcion?: Contenido;
  /** La pedida por quien lanza el aviso (la pila decide la final con `duracionDe`). */
  duracion?: number;
  /** Se puede cerrar (por defecto sí). */
  cerrable: boolean;
  accion?: unknown;
  icono?: unknown;
  /** Orden de llegada; no cambia al actualizar el aviso (un «cargando» que termina). */
  llegada: number;
  /** Cambia en cada actualización: la pila reinicia el tiempo. */
  version: number;
  alCerrar?: (aviso: Aviso) => void;
  alCerrarSolo?: (aviso: Aviso) => void;
};

type Opciones = {
  id?: string | number;
  description?: Contenido;
  duration?: number;
  dismissible?: boolean;
  action?: unknown;
  icon?: unknown;
  onDismiss?: (aviso: Aviso) => void;
  onAutoClose?: (aviso: Aviso) => void;
};

type DatosPromesa = Opciones & {
  loading?: Contenido;
  success?: Contenido | ((dato: unknown) => Contenido);
  error?: Contenido | ((dato: unknown) => Contenido);
  finally?: () => void;
};

export function crearAlmacen(traducir: (x: unknown) => unknown = (x) => x) {
  let avisos: Aviso[] = [];
  let contador = 0;
  let llegadas = 0;
  const oyentes = new Set<() => void>();
  const avisar = () => oyentes.forEach((o) => o());

  function poner(tipo: TipoDeAviso, titulo: Contenido, opciones: unknown = {}) {
    const o = (opciones && typeof opciones === "object" ? opciones : {}) as Opciones;
    const id = o.id ?? `pq-${++contador}`;
    const previo = avisos.find((a) => a.id === id);
    const aviso: Aviso = {
      id,
      tipo,
      titulo: traducir(titulo),
      descripcion: o.description === undefined ? previo?.descripcion : traducir(o.description),
      duracion: typeof o.duration === "number" ? o.duration : undefined,
      cerrable: o.dismissible !== false,
      accion: o.action ?? previo?.accion,
      icono: o.icon ?? previo?.icono,
      llegada: previo?.llegada ?? ++llegadas,
      version: (previo?.version ?? 0) + 1,
      alCerrar: o.onDismiss ?? previo?.alCerrar,
      alCerrarSolo: o.onAutoClose ?? previo?.alCerrarSolo,
    };
    avisos = previo ? avisos.map((a) => (a.id === id ? aviso : a)) : [...avisos, aviso];
    avisar();
    return id;
  }

  function quitar(id?: string | number) {
    const quedan = id === undefined ? [] : avisos.filter((a) => a.id !== id);
    // Sin cambios, la MISMA lista: `useSyncExternalStore` compara por identidad.
    if (quedan.length !== avisos.length) {
      avisos = quedan;
      avisar();
    }
    return id;
  }

  function promesa(p: unknown, datos: DatosPromesa = {}) {
    const promise =
      typeof p === "function" ? (p as () => Promise<unknown>)() : (p as Promise<unknown>);
    const id = poner("loading", datos.loading ?? "", { ...datos, duration: Infinity });
    const resolver = (v: DatosPromesa["success"], dato: unknown) =>
      typeof v === "function" ? (v as (d: unknown) => Contenido)(dato) : v;
    void Promise.resolve(promise)
      .then((dato) => {
        if (datos.success === undefined) quitar(id);
        else
          poner("success", resolver(datos.success, dato), {
            ...datos,
            id,
            duration: datos.duration,
          });
        return dato;
      })
      .catch((error) => {
        if (datos.error === undefined) quitar(id);
        else
          poner("error", resolver(datos.error, error), { ...datos, id, duration: datos.duration });
      })
      .finally(() => datos.finally?.());
    return id;
  }

  return {
    /** Los avisos en orden de llegada (el más viejo primero). La misma lista hasta que cambie. */
    lista: () => avisos,
    suscribir: (oyente: () => void) => {
      oyentes.add(oyente);
      return () => {
        oyentes.delete(oyente);
      };
    },
    poner,
    quitar,
    promesa,
  };
}

export type AlmacenAvisos = ReturnType<typeof crearAlmacen>;

/**
 * Sustituye los métodos de `toast` (el de `@payloadcms/ui`) por los del almacén. Devuelve qué
 * métodos ha sustituido. Una sola vez por objeto.
 */
export function instalarEnToast(toast: object, almacen: AlmacenAvisos) {
  const t = toast as Record<string | symbol, unknown>;
  const marca = Symbol.for("partequipos.avisosApilados");
  if (t[marca]) return [] as string[];
  const tipos: [string, TipoDeAviso][] = [
    ["success", "success"],
    ["error", "error"],
    ["warning", "warning"],
    ["info", "info"],
    ["message", "default"],
    ["loading", "loading"],
  ];
  const hechos: string[] = [];
  for (const [metodo, tipo] of tipos) {
    t[metodo] = (titulo: unknown, opciones?: unknown) => almacen.poner(tipo, titulo, opciones);
    hechos.push(metodo);
  }
  t.promise = (p: unknown, datos?: DatosPromesa) => almacen.promesa(p, datos);
  t.dismiss = (id?: string | number) => almacen.quitar(id);
  hechos.push("promise", "dismiss");
  t[marca] = true;
  return hechos;
}
