import { TextoTitulo } from "@/components/comun/TextoTitulo";
import { IconArrowRight, IconEye, IconFileDescription, type Icon } from "@tabler/icons-react";
import Image from "next/image";
import Link from "next/link";

import { BotonCotizarMaquina } from "@/components/forms/BotonCotizarMaquina";
import { LogoMarca } from "@/components/marca/LogoMarca";
import type { LogoMarca as LogoMarcaDatos } from "@/lib/marca/logoMarca";
import type { FotoDeTarjeta } from "@/lib/queries/getMaquinaria";
import { posicionFocal } from "@/lib/utils/relations";

import { FotoConFundido } from "./FotoConFundido";
import estilos from "./listado.module.css";

/**
 * Tamaño en que se pinta la foto de la tarjeta, para que el optimizador sirva
 * la que toca (medición de C, 2026-10-14). La foto va con `contain` en una
 * caja que, desde 640 px de pantalla, no pasa de 343 px (columna de 391 px
 * menos 48 de relleno; entre 640 y 1024, unos 341). Por debajo de 640, la
 * tarjeta ocupa la columna: pantalla − 100 px (márgenes y relleno). La rejilla
 * en escritorio pinta más pequeño (3 por fila, unos 295 px); en tablet va a 2
 * por fila y la foto llega a unos 430 px.
 * Sin `sizes`, con un ancho fijo de 420, se pedía w=640 (y w=1080 en 2×) en
 * cualquier pantalla.
 */
const SIZES_FOTO =
  "(min-width: 1025px) max(343px, 21.438vw), (min-width: 768px) max(430px, 26.875vw), (min-width: 640px) max(343px, 21.438vw), calc(100vw - 100px)";
/** Solo para la proporción de la foto: el ancho que se pide lo decide `sizes`. */
const ANCHO_FOTO = 384;

export type FilaTarjeta = { icono: Icon; texto: string; valor: string | null };

/**
 * Una tarjeta del listado («Categoría secundaria» de ux-9), común a nueva y a
 * usada: en lista (por defecto) o en rejilla, según el `data-vista` de la
 * lista (`CambioDeVista`). Como ux-9: en lista, «Ver producto» y «Cotizar»; en
 * rejilla, «Ver más» y, si hay PDF, «Ficha técnica». Sin página propia
 * (`href` nulo), el título va sin enlace y sin botones.
 *
 * «Cotizar» (tanda 27, t3) abre la VENTANA del formulario con la máquina, como «Cotizar este
 * equipo» de su ficha (`BotonCotizarMaquina`); sin JavaScript, baja al formulario de la ficha
 * (`#cotizar`). Mismo aspecto que antes: solo cambia lo que hace.
 */
export function TarjetaListado({
  nombre,
  titulo,
  href,
  codigo,
  resumen,
  foto,
  logo,
  logoAlt = "",
  filas,
  pdf,
  prioridad,
  flecha = false,
  fundido = false,
  cotizar,
}: {
  /** El nombre completo, para la foto sin `alt` y los textos solo para lectores. */
  nombre: string;
  titulo: string;
  href: string | null;
  /** Línea roja bajo el título (el modelo, en nueva). */
  codigo?: string | null;
  /** Texto breve bajo el título, cortado a 3 líneas con «…» (la descripción corta de un aditamento usado). */
  resumen?: string | null;
  foto: FotoDeTarjeta | null;
  /** El logo de la marca, el de todo el sitio (`LogoMarca`). */
  logo?: LogoMarcaDatos | null;
  logoAlt?: string;
  filas: FilaTarjeta[];
  pdf?: string | null;
  prioridad: boolean;
  /** Una flecha en el botón principal, que se desplaza al pasar el ratón (animación A3 de usados). */
  flecha?: boolean;
  /** La foto entra con un fundido sobre su miniatura (animación A6 de usados); nunca la prioritaria. */
  fundido?: boolean;
  /** Lo que necesita la ventana de «Cotizar»: el artículo de la máquina y la página del listado. */
  cotizar: { articulo: string; origen: string; equipoId?: number };
}) {
  const flechaBoton = flecha ? (
    <IconArrowRight size={16} stroke={2} aria-hidden="true" className={estilos.flecha} />
  ) : null;
  const posicion = foto ? posicionFocal(foto.focalX, foto.focalY) : undefined;
  return (
    <li className={estilos.tarjeta}>
      <div className={estilos.foto}>
        {foto?.url && foto.width && foto.height && fundido && !prioridad ? (
          <FotoConFundido
            src={foto.url}
            alt={foto.alt || nombre}
            width={ANCHO_FOTO}
            height={Math.round((ANCHO_FOTO * foto.height) / foto.width)}
            sizes={SIZES_FOTO}
            posicion={posicion ?? "50% 50%"}
          />
        ) : foto?.url && foto.width && foto.height ? (
          <Image
            src={foto.url}
            alt={foto.alt || nombre}
            width={ANCHO_FOTO}
            height={Math.round((ANCHO_FOTO * foto.height) / foto.width)}
            sizes={SIZES_FOTO}
            priority={prioridad}
            style={{ objectPosition: posicion }}
          />
        ) : null}
        {logo ? (
          <span className={estilos.logo}>
            <LogoMarca logo={logo} alt={logoAlt} sizes="max(96px, 6vw)" />
          </span>
        ) : null}
      </div>
      <div className={estilos.datos}>
        <h3 className={`${estilos.nombre}`}>
          {href ? (
            // El título de la PRIMERA tarjeta queda donde está el botón flotante de WhatsApp al
            // abrir la página con zoom: el botón sube lo justo para no taparlo (`WhatsAppFlotante`).
            <Link href={href} data-evita-flotante={prioridad ? "" : undefined}>
              <TextoTitulo texto={titulo} mayusculas nivel="pequeno" />
            </Link>
          ) : (
            <TextoTitulo texto={titulo} mayusculas nivel="pequeno" />
          )}
        </h3>
        {codigo ? <p className={estilos.modelo}>{codigo}</p> : null}
        {resumen ? <p className={estilos.descripcionCorta}>{resumen}</p> : null}
        <hr className={estilos.linea} />
        <ul className={estilos.lista}>
          {filas
            .filter((f) => f.valor)
            .map(({ icono: IconoFila, texto, valor }) => (
              <li key={texto}>
                <span className={estilos.circulo}>
                  <IconoFila size={16} stroke={1.8} aria-hidden="true" />
                </span>
                <span className={estilos.dato}>
                  {texto}: {valor}
                </span>
              </li>
            ))}
        </ul>
        {href ? (
          <div className={estilos.botones}>
            <Link
              href={href}
              className={`${estilos.boton} ${estilos.botonRojo} ${estilos.soloLista}`}
            >
              <IconEye size={18} stroke={1.8} aria-hidden="true" />
              Ver producto<span className="sr-only">: {nombre}</span>
              {flechaBoton}
            </Link>
            <BotonCotizarMaquina
              maquina={{ nombre, articulo: cotizar.articulo, equipoId: cotizar.equipoId }}
              origen={cotizar.origen}
              href={`${href}#cotizar`}
              className={`${estilos.boton} ${estilos.botonNegro} ${estilos.soloLista}`}
            >
              Cotizar<span className="sr-only">: {nombre}</span>
            </BotonCotizarMaquina>
            <Link
              href={href}
              className={`${estilos.boton} ${estilos.botonRojo} ${estilos.soloRejilla}`}
            >
              Ver más<span className="sr-only">: {nombre}</span>
              {flechaBoton}
            </Link>
            {pdf ? (
              <a
                href={pdf}
                className={`${estilos.boton} ${estilos.botonNegro} ${estilos.soloRejilla}`}
              >
                <IconFileDescription size={18} stroke={1.8} aria-hidden="true" />
                Ficha técnica<span className="sr-only"> de {nombre} (PDF)</span>
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </li>
  );
}
