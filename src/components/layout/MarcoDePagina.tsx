import Link from "next/link";

import { RUTA_POLITICA_DATOS } from "@/lib/formularios/autorizacionDatos";
import { seoConfig } from "@/lib/seo/config";

import estilos from "./marcoDePagina.module.css";

/**
 * «MOSTRAR LA CABECERA DEL SITIO» Y «MOSTRAR EL PIE DEL SITIO» de una página (tanda 28, tarea 2).
 *
 * MISMO MECANISMO QUE `PieSinTarjeta`: la cabecera y el pie están en el layout raíz, que no recibe
 * nada de la página, y leer la ruta allí haría dinámicas todas las páginas estáticas. La página
 * pinta un MARCADOR desde el servidor y el CSS de la cabecera y del pie lo aplica
 * (`body:has([data-sin-cabecera])`, `body:has([data-sin-pie])`) desde el primer pintado, sin
 * JavaScript y sin CLS. Un navegador sin `:has()` enseña la cabecera y el pie, como siempre.
 *
 * - Sin cabecera se mantienen el enlace «Saltar al contenido» y el WhatsApp flotante (están fuera
 *   de la cabecera, en el layout).
 * - Sin pie queda una línea mínima con © y el enlace a la política de tratamiento de datos
 *   (Ley 1581 de 2012), con hueco para el WhatsApp flotante.
 * - La portada no tiene estas opciones (el campo no se ofrece y aquí no se pinta nada).
 */
export const ATRIBUTO_SIN_CABECERA = "data-sin-cabecera";
export const ATRIBUTO_SIN_PIE = "data-sin-pie";

export function MarcoDePagina({
  mostrarCabecera,
  mostrarPie,
}: {
  mostrarCabecera: boolean;
  mostrarPie: boolean;
}) {
  return (
    <>
      {mostrarCabecera ? null : <span {...{ [ATRIBUTO_SIN_CABECERA]: "" }} hidden />}
      {mostrarPie ? null : (
        <footer className={estilos.pieMinimo} {...{ [ATRIBUTO_SIN_PIE]: "" }}>
          <p className={estilos.linea}>
            © {new Date().getFullYear()} {seoConfig.siteName}
            <span aria-hidden="true"> · </span>
            <Link href={RUTA_POLITICA_DATOS} className={estilos.enlace}>
              Política de tratamiento de datos
            </Link>
          </p>
        </footer>
      )}
    </>
  );
}
