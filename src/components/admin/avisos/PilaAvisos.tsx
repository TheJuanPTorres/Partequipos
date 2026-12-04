"use client";

import { toast as avisar, useConfig } from "@payloadcms/ui";
import {
  IconAlertCircle,
  IconAlertTriangle,
  IconCircleCheck,
  IconInfoCircle,
  IconLoader2,
  IconX,
} from "@tabler/icons-react";
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from "react";
// Sonner es la librería de avisos de Payload (`@payloadcms/ui` la importa igual): su estado es
// único en la página, así que esta pila lee los MISMOS avisos que lanza Payload.
import { toast, type ToastT, useSonner } from "sonner";

import {
  ANIMACION_MS,
  DURACION_BASE_MS,
  DURACION_SONNER_MS,
  LIMITE_AVISOS,
  duracionDe,
  margenInferior,
  repartir,
  restante,
  type TipoAviso,
} from "@/lib/panel/avisosApilados";

/*
 * PILA DE AVISOS DEL PANEL (tanda 30, T2). Sustituye a la vista de Sonner de Payload, que queda
 * montada pero oculta (`.payload-toast-container` en custom.scss). La lógica, con pruebas, en
 * `src/lib/panel/avisosApilados.ts`:
 *  - el más viejo abajo y los nuevos encima; se van en orden de llegada y los de encima bajan;
 *  - como mucho `admin.toast.limit` (5) a la vez: el resto espera SIN contar tiempo;
 *  - pausa con el ratón encima, con el foco dentro y con la pestaña oculta;
 *  - errores el doble de tiempo; botón «Cerrar aviso»; anuncio a lectores de pantalla;
 *  - en móvil sube por encima de los botones de guardar si están abajo.
 */

type Aviso = ToastT & { pqDuracion?: number };

type Temporizador = { quedaba: number; reanudadoEn: number; tipo?: string; id?: number };

const BOTONES_GUARDAR =
  "#action-save, #action-publish, #action-save-draft, .doc-controls__controls button, .form-submit button";

function contenido(x: ToastT["title"] | ToastT["description"]): ReactNode {
  return typeof x === "function" ? (x as () => ReactNode)() : (x as ReactNode);
}

function duracionPedida(t: Aviso): number | undefined {
  if (typeof t.pqDuracion === "number") return t.pqDuracion;
  if (typeof t.duration === "number" && t.duration !== DURACION_SONNER_MS) return t.duration;
  return undefined;
}

function Icono({ tipo }: { tipo?: string }) {
  const p = { size: 20, stroke: 1.75, "aria-hidden": true } as const;
  if (tipo === "success") return <IconCircleCheck {...p} />;
  if (tipo === "error") return <IconAlertCircle {...p} />;
  if (tipo === "warning") return <IconAlertTriangle {...p} />;
  if (tipo === "loading") return <IconLoader2 {...p} className="pq-emergente__girando" />;
  return <IconInfoCircle {...p} />;
}

function esAccion(a: unknown): a is { label: ReactNode; onClick: (e: never) => void } {
  return !!a && typeof a === "object" && "label" in a && "onClick" in a;
}

export default function PilaAvisos({ children }: { children?: ReactNode }) {
  const { config } = useConfig();
  const limite = config.admin?.toast?.limit ?? LIMITE_AVISOS;
  const { toasts } = useSonner();

  // useSonner da el más nuevo primero; la pila trabaja en orden de llegada.
  const enOrden = useMemo(() => [...(toasts as Aviso[])].reverse(), [toasts]);
  const { visibles, enEspera } = repartir(enOrden, limite);

  const [saliendo, setSaliendo] = useState<ReadonlySet<ToastT["id"]>>(new Set());
  const [encima, setEncima] = useState(false);
  const [foco, setFoco] = useState(false);
  const [oculta, setOculta] = useState(false);
  const [abajo, setAbajo] = useState(0);

  const temporizadores = useRef(new Map<ToastT["id"], Temporizador>());
  const anunciados = useRef(new Map<ToastT["id"], string>());
  const lista = useRef<HTMLOListElement>(null);
  const regionCortes = useRef<HTMLDivElement>(null);
  const regionUrgente = useRef<HTMLDivElement>(null);
  const hayAvisos = visibles.length > 0;
  // El foco cuenta solo mientras hay avisos (al irse el último, la pila desaparece con él).
  const pausado = encima || (foco && hayAvisos) || oculta;

  const cerrar = useCallback((t: Aviso, porTiempo: boolean) => {
    const tm = temporizadores.current.get(t.id);
    if (tm?.id) window.clearTimeout(tm.id);
    temporizadores.current.delete(t.id);
    if (porTiempo) t.onAutoClose?.(t);
    else t.onDismiss?.(t);
    setSaliendo((s) => new Set(s).add(t.id));
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.setTimeout(
      () => {
        toast.dismiss(t.id);
        setSaliendo((s) => {
          const n = new Set(s);
          n.delete(t.id);
          return n;
        });
      },
      reducido ? 0 : ANIMACION_MS,
    );
  }, []);

  // Temporizadores: solo corren los visibles, y se paran con la pausa.
  const idsVisibles = visibles.map((t) => `${t.id}:${t.type ?? ""}`).join("|");
  useEffect(() => {
    const mapa = temporizadores.current;
    const vivos = new Set(visibles.map((t) => t.id));
    for (const [id, tm] of mapa) {
      if (!vivos.has(id)) {
        if (tm.id) window.clearTimeout(tm.id);
        mapa.delete(id);
      }
    }
    const ahora = Date.now();
    for (const t of visibles) {
      if (saliendo.has(t.id)) continue;
      let tm = mapa.get(t.id);
      if (!tm || tm.tipo !== t.type) {
        if (tm?.id) window.clearTimeout(tm.id);
        tm = {
          quedaba: duracionDe(t.type as TipoAviso, duracionPedida(t), DURACION_BASE_MS),
          reanudadoEn: ahora,
          tipo: t.type,
        };
        mapa.set(t.id, tm);
      }
      if (tm.quedaba === Infinity) continue;
      if (pausado) {
        if (tm.id) {
          window.clearTimeout(tm.id);
          tm.id = undefined;
          tm.quedaba = restante(tm.quedaba, tm.reanudadoEn, ahora);
        }
      } else if (!tm.id) {
        tm.reanudadoEn = ahora;
        tm.id = window.setTimeout(() => cerrar(t, true), tm.quedaba);
      }
    }
    // `visibles` cambia de identidad en cada render: manda la lista de ids y tipos.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idsVisibles, pausado, saliendo, cerrar]);

  useEffect(() => {
    const mapa = temporizadores.current;
    return () => {
      for (const tm of mapa.values()) if (tm.id) window.clearTimeout(tm.id);
    };
  }, []);

  /*
   * AVISOS DE PRUEBA, solo en un preview (`partequipos-<id>…vercel.app`, nunca el dominio publicado):
   * `?pq-avisos-prueba=7` lanza 7 avisos de error al cargar. Es lo que usa `panel:revision
   * emergentes`: Payload valida en el navegador y un formulario vacío NO saca avisos, y cualquier
   * otra forma de provocarlos escribe en la base. Pasan por `@payloadcms/ui`, como los de Payload.
   */
  useEffect(() => {
    if (!/^partequipos-[a-z0-9-]+\.vercel\.app$/.test(window.location.hostname)) return;
    const n = Number(new URLSearchParams(window.location.search).get("pq-avisos-prueba"));
    if (!Number.isInteger(n) || n < 1 || n > 20) return;
    const ids: number[] = [];
    for (let i = 1; i <= n; i++) {
      ids.push(window.setTimeout(() => avisar.error(`Aviso de prueba ${i} de ${n}`), i * 150));
    }
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, []);

  // Pestaña oculta: pausa.
  useEffect(() => {
    const cambiar = () => setOculta(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", cambiar);
    return () => document.removeEventListener("visibilitychange", cambiar);
  }, []);

  // Anuncio a lectores de pantalla de cada aviso que se hace visible (o cambia de texto, como el de
  // «cargando» al terminar). Los errores, en la región urgente. Se escribe directo en las regiones
  // (sin estado): vaciar y volver a escribir hace que un texto igual al anterior también se anuncie.
  useEffect(() => {
    const ol = lista.current;
    if (!ol) return;
    const nuevos: { texto: string; urgente: boolean }[] = [];
    for (const t of visibles) {
      const nodo = ol.querySelector<HTMLElement>(`[data-aviso-id="${CSS.escape(String(t.id))}"]`);
      const texto = nodo?.querySelector(".pq-emergente__texto")?.textContent?.trim() ?? "";
      if (!texto || anunciados.current.get(t.id) === texto) continue;
      anunciados.current.set(t.id, texto);
      nuevos.push({ texto, urgente: t.type === "error" });
    }
    const vivos = new Set(enOrden.map((t) => t.id));
    for (const id of anunciados.current.keys()) if (!vivos.has(id)) anunciados.current.delete(id);
    if (!nuevos.length) return;
    for (const [region, urgente] of [
      [regionCortes.current, false],
      [regionUrgente.current, true],
    ] as const) {
      const texto = nuevos
        .filter((n) => n.urgente === urgente)
        .map((n) => n.texto)
        .join(". ");
      if (!region || !texto) continue;
      region.textContent = "";
      window.setTimeout(() => {
        region.textContent = texto;
      }, 50);
    }
  });

  // Que no tape los botones de guardar (en móvil van abajo).
  useEffect(() => {
    if (!hayAvisos) return;
    let marco = 0;
    const medir = () => {
      marco = 0;
      const botones = [...document.querySelectorAll<HTMLElement>(BOTONES_GUARDAR)]
        .filter((b) => b.offsetParent !== null)
        .map((b) => b.getBoundingClientRect());
      setAbajo(margenInferior(botones, window.innerHeight, 0));
    };
    const pedir = () => {
      if (!marco) marco = window.requestAnimationFrame(medir);
    };
    pedir();
    window.addEventListener("resize", pedir);
    window.addEventListener("scroll", pedir, true);
    return () => {
      window.removeEventListener("resize", pedir);
      window.removeEventListener("scroll", pedir, true);
      if (marco) window.cancelAnimationFrame(marco);
    };
  }, [hayAvisos]);

  return (
    <>
      {children}
      <section
        className="pq-emergentes"
        aria-label="Avisos"
        style={abajo ? { ["--pq-emergentes-abajo" as string]: `${abajo}px` } : undefined}
        onMouseEnter={() => setEncima(true)}
        onMouseLeave={() => setEncima(false)}
        onFocus={() => setFoco(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFoco(false);
        }}
        hidden={!hayAvisos}
      >
        <ol ref={lista} className="pq-emergentes__lista">
          {visibles.map((t) => {
            const accion = esAccion(t.action) ? t.action : null;
            return (
              <li
                key={t.id}
                data-aviso-id={String(t.id)}
                data-tipo={t.type ?? "default"}
                className={`pq-emergente${saliendo.has(t.id) ? " pq-emergente--saliendo" : ""}`}
              >
                <div className="pq-emergente__marco">
                  <div className="pq-emergente__caja">
                    {t.jsx ? (
                      <div className="pq-emergente__texto">{t.jsx}</div>
                    ) : (
                      <>
                        <span className="pq-emergente__icono">
                          {t.icon ?? <Icono tipo={t.type} />}
                        </span>
                        <div className="pq-emergente__texto">
                          <p className="pq-emergente__titulo">{contenido(t.title)}</p>
                          {t.description ? (
                            <p className="pq-emergente__descripcion">{contenido(t.description)}</p>
                          ) : null}
                        </div>
                        {accion ? (
                          <button
                            type="button"
                            className="pq-emergente__accion"
                            onClick={(e) => {
                              (accion.onClick as (ev: typeof e) => void)(e);
                              if (!e.defaultPrevented) cerrar(t, false);
                            }}
                          >
                            {accion.label}
                          </button>
                        ) : null}
                      </>
                    )}
                    {t.dismissible !== false ? (
                      <button
                        type="button"
                        className="pq-emergente__cerrar"
                        aria-label="Cerrar aviso"
                        onClick={() => cerrar(t, false)}
                      >
                        <IconX size={16} stroke={2} aria-hidden />
                      </button>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
        {enEspera.length ? (
          <p className="pq-emergentes__cola">
            {enEspera.length === 1
              ? "1 aviso más en espera"
              : `${enEspera.length} avisos más en espera`}
          </p>
        ) : null}
      </section>
      <div
        ref={regionCortes}
        className="pq-solo-lectores"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      />
      <div
        ref={regionUrgente}
        className="pq-solo-lectores"
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
      />
    </>
  );
}
