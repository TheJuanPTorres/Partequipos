import Image from "next/image";
import Link from "next/link";
import { Fragment, type ReactNode } from "react";

import reserva from "@/components/blog/cabeceraArticulo.module.css";
import { LogoMarca } from "@/components/marca/LogoMarca";
import { Revelado } from "@/components/movimiento/Revelado";
import { conCorteSuave } from "@/lib/nueva/vibrocompactador";
import type { VistaEncabezado } from "@/lib/repuestos/marca";
import type { BreadcrumbItem } from "@/lib/seo/jsonLd";

import { IconoRaton } from "./IconoRaton";
import estilos from "./marca.module.css";

/**
 * ENCABEZADO DE LA PÁGINA DE MARCA DE REPUESTOS (ux-9, contenedor de la
 * plantilla 3373). Tarjeta de bordes redondeados sobre la franja de color de
 * la página, con la foto de obra de la marca de fondo, el logo de la marca
 * (`LogoMarca`, el de todo el sitio) en un cuadrado blanco, el título en dos líneas, la presentación y el icono de
 * desplazamiento.
 *
 * Componente de SERVIDOR: el título usa `Revelado` (cliente) con `alCargar`,
 * así que la animación es CSS puro desde el primer pintado, sin parpadeo.
 *
 * Lo que se aparta de ux-9 (docs/diseno/decisiones-repuestos-marca.md):
 * - Las dos líneas del título van en UN solo `<h1>` (en ux-9, dos `<h2>`).
 * - Sin foto de fondo, la tarjeta queda en el tono oscuro del velo: el texto
 *   blanco se lee y no hay hueco.
 * - El logo lleva `alt` con el nombre de la marca (en ux-9, vacío).
 *
 * `bajaSinFoto` (página de marca de maquinaria nueva, decisión de dirección del
 * 2026-10-17): sin foto de fondo, la tarjeta es más baja y el título y el texto
 * quedan centrados en vertical, en lugar de una tarjeta oscura de 630 px.
 *
 * `indice` («Plantilla 1» de Andrés, 2026-10-18): las páginas índice y las de
 * marca de nueva. La tarjeta mide el 70 % del alto de la ventana, con el
 * contenido centrado en vertical y en horizontal, y el antetítulo en rojo. Sin
 * foto y con `bajaSinFoto`, manda la tarjeta baja.
 *
 * `bajo` (página de modelo de repuestos, 2026-10-19): la tarjeta baja con o sin
 * foto; el texto largo del modelo va después, junto a su foto.
 *
 * EL CONTENIDO VA SIEMPRE CENTRADO EN VERTICAL (dirección, 2026-10-22, en toda la web): en
 * todas las variantes, también en la tarjeta de siempre (630 px), que lo dejaba arriba.
 */
export function HeroMarca({
  vista,
  anclaSiguiente,
  franja = true,
  bajaSinFoto = false,
  indice = false,
  bajo = false,
  tituloLargo = false,
  etiquetaRaton,
  migas,
  reservarTitulo = false,
  accion,
}: {
  vista: VistaEncabezado;
  anclaSiguiente: string;
  /** `false`: sin la franja amarilla tras la tarjeta (las páginas índice). */
  franja?: boolean;
  /** Sin foto de fondo, una tarjeta más baja con el contenido centrado en vertical. */
  bajaSinFoto?: boolean;
  /** Variante de las páginas índice («Plantilla 1»): 70 % de la ventana, centrada. */
  indice?: boolean;
  /** La tarjeta baja (380 px; 420 en móvil), tenga o no foto. */
  bajo?: boolean;
  /** Títulos largos de una sola línea (los de WordPress de cada modelo): más pequeños en móvil. */
  tituloLargo?: boolean;
  /** Nombre accesible del icono del ratón: adónde lleva `anclaSiguiente` («Ir a los modelos»). */
  etiquetaRaton: string;
  /**
   * Migas VISIBLES sobre el logo (la plantilla de Andrés de las líneas de lubricante, 4039),
   * con los mismos items del `BreadcrumbList`. Sin ellas, la página pone las suyas.
   */
  migas?: BreadcrumbItem[];
  /**
   * Fija el alto del `<h1>` con una copia invisible en la fuente de respaldo (la técnica de la
   * cabecera del artículo): un título de varias líneas no mueve el contenido centrado al llegar
   * Inter. Con `linea1` sola (la página de garantías, 2026-10-23), en el `<h1>`; con dos líneas
   * (las categorías técnicas, 2026-11-03), en cada una.
   */
  reservarTitulo?: boolean;
  /**
   * Un botón bajo la presentación, visible al entrar («Ver catálogo» de la página general de
   * lubricantes, petición del cliente, 2026-10-26).
   */
  accion?: ReactNode;
}) {
  const { fondo, logo } = vista;
  const baja = bajo || (bajaSinFoto && !fondo);
  // `bajo` e `indice` a la vez («Trabaja con nosotros», 2026-10-23): la altura de la baja con
  // el velo del índice, que deja el antetítulo en AA sobre la foto. Solo con `bajo` explícito:
  // la baja por `bajaSinFoto` (el índice del blog) se queda como estaba.
  const variante = baja
    ? `${estilos.heroBajo} ${bajo && indice ? estilos.heroBajoIndice : ""}`
    : indice
      ? estilos.heroIndice
      : "";
  return (
    <section className={`${estilos.heroSeccion} ${franja ? "" : estilos.heroSeccionPlano}`}>
      <div className={`${estilos.hero} ${variante}`}>
        {fondo ? (
          <Image
            src={fondo.url}
            alt=""
            fill
            // Es la imagen principal (LCP): se precarga y se pide con prioridad alta.
            preload
            fetchPriority="high"
            // La foto se recorta con cover en una caja de 630–670 px de alto: pide al menos 1200 px de ancho, o se amplía.
            sizes="max(100vw, max(1200px, 75vw))"
            className={estilos.fondo}
            style={{ objectPosition: fondo.posicion }}
          />
        ) : null}
        <div className={estilos.velo} aria-hidden="true" />

        <div className={estilos.heroContenido}>
          {migas && migas.length > 0 ? (
            <nav aria-label="Ruta de navegación" className={estilos.migasHero}>
              <ol>
                {migas.map((m, i) =>
                  i === migas.length - 1 ? (
                    <li key={m.path} aria-current="page">
                      {m.nombre}
                    </li>
                  ) : (
                    <li key={m.path}>
                      <Link href={`${m.path.replace(/\/$/, "")}/`}>{m.nombre}</Link>
                    </li>
                  ),
                )}
              </ol>
            </nav>
          ) : null}

          {logo ? (
            <div className={estilos.placa}>
              <LogoMarca
                logo={logo}
                alt={logo.alt}
                sizes="max(120px, 7.5vw)"
                className={estilos.logo}
              />
            </div>
          ) : null}

          {vista.antetitulo ? <p className={estilos.antetituloHero}>{vista.antetitulo}</p> : null}

          {reservarTitulo && !vista.linea2 ? (
            <h1
              className={`${estilos.h1} ${tituloLargo ? estilos.h1Largo : ""} ${estilos.h1Reservado}`}
              data-reserva={vista.linea1}
            >
              <Revelado
                como="span"
                alCargar
                ritmo="titulo"
                texto={conCorteSuave(vista.linea1)}
                className={estilos.linea1}
              />
            </h1>
          ) : (
            <h1 className={`${estilos.h1} ${tituloLargo ? estilos.h1Largo : ""}`}>
              {[
                { texto: vista.linea1, clase: estilos.linea1 },
                { texto: vista.linea2, clase: estilos.linea2 },
              ]
                .filter((l) => l.texto)
                .map((l, i) => {
                  const linea = (
                    <Revelado
                      key={i}
                      como="span"
                      alCargar
                      ritmo="titulo"
                      texto={conCorteSuave(l.texto)}
                      className={l.clase}
                    />
                  );
                  // Con dos líneas, la reserva va por línea: cada una con su tamaño
                  // (categorías técnicas, 2026-11-03: CLS 0,056 a 390 al llegar Inter).
                  const bloque = reservarTitulo ? (
                    <span
                      key={i}
                      className={`${l.clase} ${estilos.lineaReservada}`}
                      data-reserva={l.texto}
                    >
                      {linea}
                    </span>
                  ) : (
                    linea
                  );
                  // Un espacio entre las dos líneas: sin él, el texto del `<h1>` (lectores de
                  // pantalla, buscadores) las juntaba («…pesadaTREN DE RODAJE»). En el `<h1>`
                  // flex, un espacio entre hijos no se pinta: nada cambia a la vista (2026-11-08).
                  return i === 0 ? bloque : <Fragment key={i}> {bloque}</Fragment>;
                })}
            </h1>
          )}

          {/*
           * Sin desplazamiento al llegar Inter (medido: CLS 0,073 a 1440 en el tipo
           * de repuestos): el alto lo fija una copia invisible del texto en la
           * fuente de respaldo, la técnica de la cabecera del artículo.
           */}
          {vista.descripcion ? (
            <p
              className={`${estilos.presentacion} ${reserva.reserva}`}
              data-reserva={vista.descripcion}
            >
              <span>{vista.descripcion}</span>
            </p>
          ) : null}

          {accion ? <div className={estilos.accionHero}>{accion}</div> : null}

          <IconoRaton href={`#${anclaSiguiente}`} etiqueta={etiquetaRaton} />
        </div>
      </div>
    </section>
  );
}
