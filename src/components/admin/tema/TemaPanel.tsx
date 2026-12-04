"use client";

import { useAuth, usePreferences, useTheme } from "@payloadcms/ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ReactNode } from "react";

import {
  CLAVE_TEMA,
  leerPreferenciaTema,
  TEMA_POR_DEFECTO,
  temaParaPayload,
  type PreferenciaTema,
} from "@/lib/panel/tema";

/**
 * PROVEEDOR DEL TEMA DEL PANEL (tanda 29 t5; `admin.components.providers`). Decide el tema con la
 * elección del usuario (`src/lib/panel/tema.ts`) y lo aplica con el `setTheme` de Payload:
 *
 * - **Primero lo de este navegador** (`localStorage`, sin esperar a la red) y después la preferencia
 *   del usuario en Payload, que manda: así le sigue en cualquier equipo.
 * - **«Según la hora»** se revisa cada minuto: a las 6:00 y a las 18:00 cambia sin recargar.
 * - **«Automático»** escucha al sistema: si el sistema cambia, el panel también (Payload solo lo
 *   mira al cargar).
 *
 * `setTheme` guarda además la cookie de Payload, así que la carga siguiente ya llega pintada con
 * el tema bueno desde el servidor (sin destello), salvo justo al cruzar las 6:00 o las 18:00.
 */
const ALMACEN = "pq-tema";

const sinSuscripcion = () => () => undefined;
function leerNavegador(): string {
  try {
    return window.localStorage.getItem(ALMACEN) ?? "-";
  } catch {
    return "-";
  }
}

type ContextoTema = {
  preferencia: PreferenciaTema;
  elegir: (preferencia: PreferenciaTema) => void;
};

const Contexto = createContext<ContextoTema | null>(null);

export function useTemaPanel(): ContextoTema | null {
  return useContext(Contexto);
}

export default function TemaPanel({ children }: { children?: ReactNode }) {
  const { setTheme } = useTheme();
  const { getPreference, setPreference } = usePreferences();
  const { user } = useAuth();
  /*
   * Lo de este navegador, sin esperar a la red. En el servidor y durante la hidratación, `null`
   * (así el HTML coincide); después, lo guardado o «-» si no hay nada.
   */
  const delNavegador = useSyncExternalStore(sinSuscripcion, leerNavegador, () => null);
  const [delUsuario, setDelUsuario] = useState<PreferenciaTema | null>(null);
  const [elegida, setElegida] = useState<PreferenciaTema | null>(null);
  const preferencia: PreferenciaTema | null =
    elegida ??
    delUsuario ??
    (delNavegador === null
      ? null
      : leerPreferenciaTema(delNavegador === "-" ? TEMA_POR_DEFECTO : delNavegador));
  const aplicado = useRef<string | null>(null);

  const aplicar = useCallback(
    (p: PreferenciaTema, forzar = false) => {
      const tema = temaParaPayload(p, new Date());
      if (!forzar && aplicado.current === tema) return;
      aplicado.current = tema;
      // El tipo `Theme` de Payload no incluye «auto», pero su `setTheme` lo acepta y lo resuelve
      // con el sistema (`providers/Theme`, el mismo valor que usa su propio selector).
      setTheme(tema as Parameters<typeof setTheme>[0]);
    },
    [setTheme],
  );

  // La del usuario en Payload, que manda.
  const idUsuario = user?.id;
  useEffect(() => {
    if (idUsuario === undefined) return;
    let vivo = true;
    getPreference(CLAVE_TEMA).then(
      (valor) => {
        if (vivo && valor !== undefined && valor !== null)
          setDelUsuario(leerPreferenciaTema(valor));
      },
      () => undefined,
    );
    return () => {
      vivo = false;
    };
  }, [idUsuario, getPreference]);

  useEffect(() => {
    if (preferencia === null) return undefined;
    try {
      window.localStorage.setItem(ALMACEN, preferencia);
    } catch {
      /* nada */
    }
    aplicar(preferencia);
    if (preferencia === "hora") {
      const reloj = window.setInterval(() => aplicar("hora"), 60_000);
      return () => window.clearInterval(reloj);
    }
    if (preferencia === "auto" && window.matchMedia) {
      const consulta = window.matchMedia("(prefers-color-scheme: dark)");
      const cambio = () => aplicar("auto", true);
      consulta.addEventListener("change", cambio);
      return () => consulta.removeEventListener("change", cambio);
    }
    return undefined;
  }, [preferencia, aplicar]);

  const elegir = useCallback(
    (p: PreferenciaTema) => {
      setElegida(p);
      void setPreference(CLAVE_TEMA, p);
    },
    [setPreference],
  );

  return (
    <Contexto.Provider value={{ preferencia: preferencia ?? TEMA_POR_DEFECTO, elegir }}>
      {children}
    </Contexto.Provider>
  );
}
