import Image from "next/image";
import Link from "next/link";

import { IconoDato } from "@/components/ficha/IconoDato";
import { BotonCotizarMaquina } from "@/components/forms/BotonCotizarMaquina";
import type { TarjetaEquipo as Datos } from "@/lib/nueva/paginaMarcaAndres";

import estilos from "./marcaNueva.module.css";

/**
 * TARJETA DE UN EQUIPO de la plantilla de Andrés (4023): foto, nombre, 3–4 datos
 * «Destacar» de su ficha técnica (con el nombre uniforme de la ficha nueva y como mucho 2 líneas), «Ver ficha» y «Cotizar» (la ventana
 * del formulario con el equipo, como «Cotizar este equipo» de su ficha —tanda 27, t3; antes, la
 * de «Contáctanos» sin el equipo—; sin JavaScript, baja al formulario de la página).
 */
export function TarjetaEquipo({
  equipo,
  anclaContacto,
  prioridad = false,
}: {
  equipo: Datos;
  anclaContacto: string;
  prioridad?: boolean;
}) {
  const { foto } = equipo;
  const idTitulo = `equipo-${equipo.id}`;
  return (
    <li className={estilos.tarjeta}>
      <div className={estilos.foto}>
        {foto?.url ? (
          <Image
            src={foto.url}
            alt=""
            fill
            priority={prioridad}
            sizes="(max-width: 767px) 90vw, (max-width: 1024px) 45vw, max(400px, 25vw)"
            className={estilos.fotoImg}
            style={{ objectPosition: foto.posicion }}
          />
        ) : null}
      </div>
      <h3 id={idTitulo} className={estilos.nombre}>
        {equipo.nombre}
      </h3>
      {equipo.datos.length > 0 ? (
        <ul className={estilos.datos}>
          {equipo.datos.map((d) => (
            // El texto, como mucho 2 líneas con «…» (CSS); entero al pasar el ratón (`title`) y
            // para los lectores de pantalla (el recorte es solo visual).
            <li key={d.etiqueta} className={estilos.dato} title={`${d.etiqueta}: ${d.valor}`}>
              <IconoDato icono={d.icono} className={estilos.datoIcono} />
              <span className={estilos.datoTexto}>
                <strong>{d.etiqueta}:</strong> {d.valor}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <div className={estilos.acciones}>
        <Link href={equipo.href} className={estilos.botonFicha} aria-describedby={idTitulo}>
          Ver ficha
        </Link>
        <BotonCotizarMaquina
          maquina={{ nombre: equipo.nombre, articulo: equipo.articulo, equipoId: equipo.id }}
          href={`#${anclaContacto}`}
          className={estilos.botonCotizar}
          ariaLabel={`Cotizar ${equipo.nombre}`}
        >
          Cotizar
        </BotonCotizarMaquina>
      </div>
    </li>
  );
}
