"use client";

import dynamic from "next/dynamic";
import { useRef, useState, type ReactNode } from "react";

import { MARCA_BOTON } from "@/lib/panel/vistaRapida/vecinas";

/** La ventana solo se descarga al abrir la primera. */
const VentanaVistaRapida = dynamic(() => import("./VentanaVistaRapida"), { ssr: false });

export type Fila = { coleccion: string; id: string; nombre: string };

/**
 * LA MINIATURA DE UNA FILA, COMO BOTÓN DE «VISTA RÁPIDA» (tanda 28 t1). Abre la ventana con las
 * fotos y los datos del elemento sin salir de la lista; el NOMBRE de la fila sigue abriendo la
 * ficha. Al cerrar, el foco vuelve a la miniatura del elemento que se estaba viendo.
 */
export default function BotonVistaRapida({
  coleccion,
  id,
  nombre,
  children,
}: Fila & { children: ReactNode }) {
  const boton = useRef<HTMLButtonElement>(null);
  const [abierta, setAbierta] = useState(false);

  return (
    <>
      <button
        ref={boton}
        type="button"
        className="pq-miniatura-boton"
        aria-label={`Vista rápida de ${nombre}`}
        title="Vista rápida"
        aria-haspopup="dialog"
        {...{ [MARCA_BOTON]: "" }}
        data-coleccion={coleccion}
        data-id={id}
        data-nombre={nombre}
        onClick={(e) => {
          // Dentro de «Elegir existente», la fila no tiene que darse por elegida.
          e.stopPropagation();
          setAbierta(true);
        }}
      >
        {children}
      </button>
      {abierta ? (
        <VentanaVistaRapida
          inicial={{ coleccion, id, nombre }}
          origen={() => boton.current}
          alCerrar={(ultimo) => {
            setAbierta(false);
            (ultimo ?? boton.current)?.focus();
          }}
        />
      ) : null}
    </>
  );
}
