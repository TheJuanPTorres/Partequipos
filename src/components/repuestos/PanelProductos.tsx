"use client";

import { IconMessageCircle, IconSearch, IconX } from "@tabler/icons-react";
import {
  lazy,
  Suspense,
  useEffect,
  useId,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from "react";

import { BotonTienda } from "@/components/tienda/BotonTienda";
import type { ConfigFormulario } from "@/lib/formularios/configFormulario";
import { tituloDeVentana } from "@/lib/formularios/tituloVentana";
import { coincideProducto } from "@/lib/repuestos/buscarProducto";
import { cotizacionDeProducto } from "@/lib/repuestos/cotizarProducto";

import estilos from "./panelProductos.module.css";

/** La ventana de cotización (con su formulario) no viaja hasta pulsar un producto. */
const VentanaFormulario = lazy(() =>
  import("@/components/forms/VentanaFormulario").then((m) => ({ default: m.VentanaFormulario })),
);

export type ProductoPanel = {
  nombre: string;
  /** Su destino de «Ver en la tienda», ya resuelto. */
  tienda: string | null;
};

/**
 * PANEL «VER PRODUCTOS» DE REPUESTOS (tanda 27, diseño del cliente): una hoja que sube desde abajo
 * con los productos de un grupo, SIN foto (los productos no tienen imagen). Componente propio de
 * repuestos; el panel compartido de maquinaria nueva (`VerTodosEquipos`) no se toca.
 *
 * - `<dialog>` nativo con `showModal()`: foco atrapado, Esc, fondo inerte y velo. Pantalla completa
 *   en el móvil. El foco va al título al abrir y vuelve al botón que lo abrió al cerrar. La página
 *   de atrás no se desplaza.
 * - Título «NOMBRE (n)» centrado (n cambia al buscar) y X redonda.
 * - Buscador «Busca un producto» (sin tildes ni mayúsculas, por palabras) con estado sin resultados.
 * - Cuadrícula de tarjetas: 2 columnas en el móvil, 3 en md, 4 en lg y 5 en xl, todas de la misma
 *   altura por fila. Cada una: nombre en mayúsculas (sin cortar) y, al pie, el botón de tienda y
 *   «Cotizar», que abre el formulario con el producto escrito.
 * - Sin selección: solo el hover y el foco. Con «reducir movimiento», sin barrido.
 *
 * MEJORA PROGRESIVA: el disparador es un enlace a la lista que la página lleva en el HTML (Google
 * y quien no tiene JavaScript); con JavaScript, el clic normal abre el panel.
 */
export function PanelProductos({
  titulo,
  href,
  productos,
  formulario,
  categoria,
  className,
  etiqueta = "Ver productos",
  describedBy,
}: {
  titulo: string;
  href: string;
  productos: ProductoPanel[];
  formulario: ConfigFormulario;
  categoria: string;
  className?: string;
  etiqueta?: ReactNode;
  describedBy?: string;
}) {
  const [montado, setMontado] = useState(false);
  const [abierto, setAbierto] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const [consulta, setConsulta] = useState("");
  const enlace = useRef<HTMLAnchorElement>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);
  const empezoFuera = useRef(false);
  const idTitulo = useId();
  const idBuscar = useId();
  const [cotizando, setCotizando] = useState<ProductoPanel | null>(null);
  const [ventanaAbierta, setVentanaAbierta] = useState(false);
  const botonCotizado = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const d = dialogo.current;
    if (abierto && d && !d.open) {
      d.showModal();
      tituloRef.current?.focus();
    }
  }, [abierto, montado]);

  function alPulsar(e: MouseEvent<HTMLAnchorElement>) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
      return;
    }
    e.preventDefault();
    setMontado(true);
    setAbierto(true);
  }

  function cerrar() {
    const d = dialogo.current;
    if (!d || !d.open || cerrando) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.close();
      return;
    }
    setCerrando(true);
    // Red de seguridad por si `animationend` no llega (pestaña en segundo plano).
    window.setTimeout(() => dialogo.current?.open && dialogo.current.close(), 700);
  }

  const visibles = consulta.trim()
    ? productos.filter((p) => coincideProducto(p.nombre, consulta))
    : productos;
  const configVentana = cotizando
    ? cotizacionDeProducto(formulario, cotizando.nombre, categoria)
    : null;
  const vistosVentana = configVentana ? tituloDeVentana(configVentana) : null;

  return (
    <>
      <a
        ref={enlace}
        href={href}
        className={className}
        onClick={alPulsar}
        aria-haspopup="dialog"
        aria-describedby={describedBy}
      >
        {etiqueta}
      </a>
      {montado ? (
        <dialog
          ref={dialogo}
          className={estilos.panel}
          aria-labelledby={idTitulo}
          data-panel-productos=""
          data-cerrando={cerrando ? "" : undefined}
          onCancel={(e) => {
            e.preventDefault();
            cerrar();
          }}
          onClose={() => {
            setAbierto(false);
            setCerrando(false);
            setConsulta("");
            enlace.current?.focus();
          }}
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget && cerrando) dialogo.current?.close();
          }}
          onPointerDown={(e) => {
            empezoFuera.current = e.target === e.currentTarget;
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget && empezoFuera.current) cerrar();
          }}
        >
          <div className={estilos.hoja}>
            <span className={estilos.asa} aria-hidden="true" />
            <div className={estilos.cabecera}>
              <h2 id={idTitulo} ref={tituloRef} tabIndex={-1} className={estilos.titulo}>
                {titulo} <span className={estilos.cuenta}>({visibles.length})</span>
              </h2>
              <button type="button" className={estilos.cerrar} onClick={cerrar}>
                <IconX aria-hidden="true" focusable="false" stroke={2} size={22} />
                <span className="sr-only">Cerrar el listado</span>
              </button>
            </div>
            <div className={estilos.buscar} role="search">
              <label htmlFor={idBuscar} className="sr-only">
                Busca un producto
              </label>
              <IconSearch
                className={estilos.lupa}
                aria-hidden="true"
                focusable="false"
                stroke={2}
                size={20}
              />
              <input
                id={idBuscar}
                type="search"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder="Busca un producto"
                autoComplete="off"
                spellCheck={false}
                className={estilos.campo}
              />
            </div>
            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {consulta.trim()
                ? visibles.length === 0
                  ? "Ningún producto coincide."
                  : visibles.length === 1
                    ? "1 producto"
                    : `${visibles.length} productos`
                : ""}
            </p>
            <div className={estilos.cuerpo}>
              {visibles.length === 0 ? (
                <p className={estilos.vacio}>
                  Ningún producto coincide con «{consulta.trim()}».{" "}
                  <button type="button" className={estilos.limpiar} onClick={() => setConsulta("")}>
                    Ver todos
                  </button>
                </p>
              ) : (
                <ul className={estilos.lista}>
                  {visibles.map((p, i) => (
                    <li key={`${i}-${p.nombre}`} className={estilos.tarjeta}>
                      <span className={estilos.nombre}>{p.nombre}</span>
                      <span className={estilos.acciones}>
                        {p.tienda ? (
                          <BotonTienda
                            href={p.tienda}
                            origen="producto"
                            nombre={p.nombre}
                            className={estilos.tienda}
                          />
                        ) : null}
                        <button
                          type="button"
                          className={estilos.cotizar}
                          aria-haspopup="dialog"
                          data-evita-flotante=""
                          onClick={(ev) => {
                            botonCotizado.current = ev.currentTarget;
                            setCotizando(p);
                            setVentanaAbierta(true);
                          }}
                        >
                          <IconMessageCircle
                            aria-hidden="true"
                            focusable="false"
                            stroke={2}
                            size={16}
                          />
                          Cotizar
                          <span className="sr-only">: {p.nombre}</span>
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </dialog>
      ) : null}
      {configVentana && vistosVentana ? (
        <Suspense fallback={null}>
          <VentanaFormulario
            abierta={ventanaAbierta}
            titulo={vistosVentana.visible}
            nombreAccesible={vistosVentana.accesible}
            formulario={configVentana}
            alCerrar={() => {
              setVentanaAbierta(false);
              botonCotizado.current?.focus();
            }}
          />
        </Suspense>
      ) : null}
    </>
  );
}
