"use client";

import type { ReactNode } from "react";

import { BotonFormulario } from "@/components/forms/BotonFormulario";
import { useDatosContacto } from "@/components/forms/ContextoContacto";
import { cotizacionDeMaquina } from "@/lib/formularios/configFormulario";

/**
 * «COTIZAR» DE UNA MÁQUINA en una tarjeta (tanda 27, t3; Juan Pablo, 2026-12-01): abre la ventana
 * del formulario con la MISMA configuración que «Cotizar este equipo» de su ficha
 * (`cotizacionDeMaquina`), sin salir de la página. La solicitud guarda como origen la página
 * donde se pulsó (con su paginación). Al cerrar la ventana, el foco vuelve al botón
 * (`BotonFormulario`).
 *
 * Sin JavaScript —o con Ctrl, ⌘, Mayús o el botón central— es el enlace de siempre (`href`: el
 * formulario de la ficha o el de la página). Lo usan las tarjetas de los listados de usadas
 * (`TarjetaListado`) y las de nueva (`TarjetaEquipo`, `TarjetaKit`).
 */
export function BotonCotizarMaquina({
  maquina,
  href,
  origen = "/contactanos/",
  className,
  ariaLabel,
  children,
}: {
  maquina: { nombre: string; articulo: string; equipoId?: number };
  /** Destino sin JavaScript. */
  href: string;
  /**
   * Ruta de la página. Al pulsar manda la dirección del navegador (`origenDePagina`); esta queda
   * de respaldo.
   */
  origen?: string;
  className?: string;
  ariaLabel?: string;
  children: ReactNode;
}) {
  const datos = useDatosContacto();
  if (!datos) {
    return (
      <a href={href} className={className} aria-label={ariaLabel}>
        {children}
      </a>
    );
  }
  return (
    <BotonFormulario
      href={href}
      className={className}
      ariaLabel={ariaLabel}
      origenDePagina
      formulario={cotizacionDeMaquina({
        ...maquina,
        origen,
        siteKey: datos.siteKey,
        whatsapp: datos.whatsapp,
      })}
    >
      {children}
    </BotonFormulario>
  );
}
