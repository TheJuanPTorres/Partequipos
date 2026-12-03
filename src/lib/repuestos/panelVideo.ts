/**
 * MÁQUINA DE ESTADOS DEL PANEL CON VÍDEO, con RATÓN (tanda 27, t6, versión 2; Juan Pablo,
 * 2026-12-01). Pura: recibe un evento y devuelve el estado nuevo y los EFECTOS que el DOM tiene
 * que hacer (programar o cancelar un temporizador, precargar el vídeo, abrir o cerrar el panel).
 *
 *   reposo → intención → abriendo → abierta → cerrando → reposo
 *
 * - Intención: 400 ms con el cursor (o el foco de teclado) en la tarjeta. Moverse dentro no la
 *   reinicia; salir la cancela. A los 150 ms empieza a descargarse el vídeo.
 * - Cambio rápido: durante 400 ms tras un cierre, otra tarjeta abre a los 120 ms.
 * - Abierta: el panel captura el cursor. Salir del panel lo cierra tras 150 ms de gracia; volver a
 *   entrar la cancela. Lo que pasa con la TARJETA mientras el panel está abierto (el panel la tapa
 *   y el navegador da «salir de la tarjeta») no cuenta: es la propia animación.
 * - Cerrar YA: rueda o scroll, Esc, clic fuera, cambio de tamaño, pestaña oculta o perder el foco.
 * - Un solo panel. Con el cursor FUERA del panel y sobre otra tarjeta, esa queda pendiente: al
 *   terminar el cierre del panel (tras la gracia) se abre con la espera corta, sin tener que salir
 *   y volver a entrar (tanda 28, t3). Con el cursor dentro, las vecinas que tapa no cuentan.
 */

export const INTENCION_MS = 400;
export const INTENCION_RAPIDA_MS = 120;
export const VENTANA_RAPIDA_MS = 400;
export const PRECARGA_MS = 150;
export const GRACIA_MS = 150;

export type Fase = "reposo" | "intencion" | "abriendo" | "abierta" | "cerrando";

export type EstadoPanel = {
  fase: Fase;
  /** La tarjeta de la intención o del panel. */
  tarjeta: string | null;
  /** ¿El cursor está dentro del panel? (con el panel abriendo o abierto). */
  dentro: boolean;
  /** Cuándo terminó el último cierre (para el cambio rápido). */
  ultimoCierre: number;
  /** Tarjeta en la que se entró mientras otro panel se cerraba: arranca al terminar el cierre. */
  pendiente: string | null;
  /** El cierre en curso es un CAMBIO directo a `pendiente` (cierre corto y apertura sin espera). */
  cambio: boolean;
};

export const REPOSO: EstadoPanel = {
  fase: "reposo",
  tarjeta: null,
  dentro: false,
  ultimoCierre: -Infinity,
  pendiente: null,
  cambio: false,
};

export type Temporizador = "intencion" | "precarga" | "gracia";

export type EventoPanel =
  | { tipo: "entrarTarjeta"; tarjeta: string; ahora: number }
  | { tipo: "salirTarjeta"; tarjeta: string }
  | { tipo: "vence"; temporizador: Temporizador }
  /** `bajo`: la tarjeta bajo el cursor, mirada por posición sin el panel (si el cursor está fuera). */
  | { tipo: "abierta"; dentro: boolean; bajo?: string | null }
  | { tipo: "entrarPanel" }
  | { tipo: "salirPanel" }
  | { tipo: "cerrarYa" }
  | { tipo: "cerrada"; ahora: number };

export type EfectoPanel =
  | { tipo: "programar"; temporizador: Temporizador; ms: number }
  | { tipo: "cancelar"; temporizador: Temporizador }
  | { tipo: "precargar"; tarjeta: string }
  | { tipo: "descartar"; tarjeta: string }
  | { tipo: "abrir"; tarjeta: string }
  /** `rapido`: un cambio directo a otra tarjeta (sin el fundido previo y encogiendo más deprisa). */
  | { tipo: "cerrar"; tarjeta: string; rapido?: boolean };

type Resultado = { estado: EstadoPanel; efectos: EfectoPanel[] };

const CANCELAR_TODO: EfectoPanel[] = (["intencion", "precarga", "gracia"] as const).map(
  (temporizador) => ({ tipo: "cancelar", temporizador }),
);

/** Empieza la intención sobre `tarjeta`: 400 ms, o 120 si hubo un cierre hace menos de 400. */
function empezar(e: EstadoPanel, tarjeta: string, ahora: number): Resultado {
  const espera = ahora - e.ultimoCierre < VENTANA_RAPIDA_MS ? INTENCION_RAPIDA_MS : INTENCION_MS;
  return {
    estado: { ...e, fase: "intencion", tarjeta, dentro: false, pendiente: null },
    efectos: [
      ...CANCELAR_TODO,
      { tipo: "programar", temporizador: "intencion", ms: espera },
      espera > PRECARGA_MS
        ? { tipo: "programar", temporizador: "precarga", ms: PRECARGA_MS }
        : { tipo: "precargar", tarjeta },
    ],
  };
}

function cerrar(e: EstadoPanel): Resultado {
  return {
    estado: { ...e, fase: "cerrando", dentro: false, cambio: false },
    efectos: [...CANCELAR_TODO, { tipo: "cerrar", tarjeta: e.tarjeta! }],
  };
}

/**
 * CAMBIO directo a otra tarjeta (tanda 28, t3): con el cursor ya fuera del panel y sobre `tarjeta`,
 * el panel se cierra enseguida (sin gracia y deprisa) y, al terminar, `tarjeta` se abre sin espera.
 * Así, recorriendo una fila con una parada de medio segundo en cada tarjeta, cada una crece y suena.
 */
function cambiar(e: EstadoPanel, tarjeta: string): Resultado {
  return {
    estado: { ...e, fase: "cerrando", dentro: false, pendiente: tarjeta, cambio: true },
    efectos: [
      ...CANCELAR_TODO,
      { tipo: "cerrar", tarjeta: e.tarjeta!, rapido: true },
      // Mientras se cierra el actual, el vídeo de la nueva ya se prepara.
      { tipo: "precargar", tarjeta },
    ],
  };
}

const igual = (e: EstadoPanel): Resultado => ({ estado: e, efectos: [] });

export function reducirPanel(e: EstadoPanel, ev: EventoPanel): Resultado {
  switch (e.fase) {
    case "reposo":
      return ev.tipo === "entrarTarjeta" ? empezar(e, ev.tarjeta, ev.ahora) : igual(e);

    case "intencion":
      switch (ev.tipo) {
        case "entrarTarjeta":
          // Moverse dentro de la misma no reinicia la cuenta; otra tarjeta, empieza de nuevo.
          if (ev.tarjeta === e.tarjeta) return igual(e);
          return {
            estado: empezar(e, ev.tarjeta, ev.ahora).estado,
            efectos: [
              { tipo: "descartar", tarjeta: e.tarjeta! },
              ...empezar(e, ev.tarjeta, ev.ahora).efectos,
            ],
          };
        case "salirTarjeta":
        case "cerrarYa":
          if (ev.tipo === "salirTarjeta" && ev.tarjeta !== e.tarjeta) return igual(e);
          return {
            estado: { ...e, fase: "reposo", tarjeta: null },
            efectos: [...CANCELAR_TODO, { tipo: "descartar", tarjeta: e.tarjeta! }],
          };
        case "vence":
          if (ev.temporizador === "precarga")
            return { estado: e, efectos: [{ tipo: "precargar", tarjeta: e.tarjeta! }] };
          if (ev.temporizador === "intencion")
            return {
              // El panel se abre bajo el cursor y cubre la tarjeta: el cursor queda dentro.
              estado: { ...e, fase: "abriendo", dentro: true },
              efectos: [
                { tipo: "precargar", tarjeta: e.tarjeta! },
                { tipo: "abrir", tarjeta: e.tarjeta! },
              ],
            };
          return igual(e);
        default:
          return igual(e);
      }

    case "abriendo":
    case "abierta":
      switch (ev.tipo) {
        case "abierta":
          if (e.fase !== "abriendo") return igual(e);
          // Al terminar la animación se mira dónde quedó el cursor: fuera y sobre otra tarjeta, cambio.
          if (!ev.dentro && ev.bajo && ev.bajo !== e.tarjeta) return cambiar(e, ev.bajo);
          return ev.dentro
            ? igual({ ...e, fase: "abierta", dentro: true })
            : {
                estado: { ...e, fase: "abierta", dentro: false },
                efectos: [{ tipo: "programar", temporizador: "gracia", ms: GRACIA_MS }],
              };
        case "entrarPanel":
          return {
            estado: { ...e, dentro: true, pendiente: null },
            efectos: [{ tipo: "cancelar", temporizador: "gracia" }],
          };
        case "salirPanel":
          // Durante la animación, las salidas no cierran (se mira al terminar), pero se apuntan: si
          // el cursor llega a otra tarjeta, es un cambio.
          if (e.fase === "abriendo") return igual({ ...e, dentro: false });
          return {
            estado: { ...e, dentro: false },
            efectos: [{ tipo: "programar", temporizador: "gracia", ms: GRACIA_MS }],
          };
        case "vence":
          return ev.temporizador === "gracia" && !e.dentro ? cerrar(e) : igual(e);
        case "cerrarYa":
          return cerrar(e);
        case "entrarTarjeta":
          // Con el cursor FUERA del panel y sobre otra tarjeta: cambio a esa (tanda 28, t3). Con
          // el cursor dentro, son las vecinas que el panel tapa: no cuentan.
          if (e.dentro || ev.tarjeta === e.tarjeta) return igual(e);
          return cambiar(e, ev.tarjeta);
        case "salirTarjeta":
          return ev.tarjeta === e.pendiente ? igual({ ...e, pendiente: null }) : igual(e);
        default:
          return igual(e);
      }

    case "cerrando":
      switch (ev.tipo) {
        case "entrarTarjeta":
          // En un cambio directo, el vídeo de la nueva se prepara ya.
          return {
            estado: { ...e, pendiente: ev.tarjeta },
            efectos: e.cambio ? [{ tipo: "precargar", tarjeta: ev.tarjeta }] : [],
          };
        case "salirTarjeta":
          return ev.tarjeta === e.pendiente ? igual({ ...e, pendiente: null }) : igual(e);
        case "cerrada": {
          const reposo: EstadoPanel = { ...REPOSO, ultimoCierre: ev.ahora };
          if (e.pendiente && e.cambio)
            // Cambio directo: se abre ya, bajo el cursor (el panel cubre la tarjeta).
            return {
              estado: { ...reposo, fase: "abriendo", tarjeta: e.pendiente, dentro: true },
              efectos: [
                ...CANCELAR_TODO,
                { tipo: "precargar", tarjeta: e.pendiente },
                { tipo: "abrir", tarjeta: e.pendiente },
              ],
            };
          return e.pendiente ? empezar(reposo, e.pendiente, ev.ahora) : igual(reposo);
        }
        default:
          return igual(e);
      }
  }
}
