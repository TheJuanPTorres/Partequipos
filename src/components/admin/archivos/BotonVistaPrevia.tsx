"use client";

import { IconEye } from "@tabler/icons-react";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";

/** La ventana (con el visor de PDF dentro) solo se descarga al abrir la primera. */
const VentanaVistaPrevia = dynamic(() => import("./VentanaVistaPrevia"), { ssr: false });

/**
 * «VISTA PREVIA» de un archivo (tanda 27 t5): el ojo de cada fila. Abre la ventana sin salir de
 * la lista ni del selector «Elegir existente»; al cerrarla, el foco vuelve aquí.
 */
export default function BotonVistaPrevia({
  coleccion,
  id,
  nombre,
}: {
  coleccion: string;
  id: number | string;
  nombre: string;
}) {
  const boton = useRef<HTMLButtonElement>(null);
  const [abierta, setAbierta] = useState(false);

  return (
    <>
      <button
        ref={boton}
        type="button"
        className="pq-accion-archivo"
        aria-label={`Vista previa de ${nombre}`}
        title="Vista previa"
        aria-haspopup="dialog"
        onClick={(e) => {
          // Dentro de «Elegir existente», la fila no tiene que darse por elegida.
          e.stopPropagation();
          setAbierta(true);
        }}
      >
        <IconEye aria-hidden="true" size={18} stroke={1.75} />
      </button>
      {abierta ? (
        <VentanaVistaPrevia
          coleccion={coleccion}
          id={id}
          nombre={nombre}
          origen={() => boton.current}
          alCerrar={() => {
            setAbierta(false);
            boton.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}
