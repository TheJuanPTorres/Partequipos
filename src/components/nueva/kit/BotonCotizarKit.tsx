import { IconArrowRight } from "@tabler/icons-react";

import { BotonCotizarMaquina } from "@/components/forms/BotonCotizarMaquina";

/**
 * «Cotizar» de la tarjeta de un modelo (2026-10-25): NUESTRA ventana de cotización
 * (`VentanaFormulario`, con el botón verde de WhatsApp) con el equipo como referencia. Desde la
 * tanda 27 (t3), con la MISMA configuración que «Cotizar este equipo» de su ficha
 * (`BotonCotizarMaquina`): el mensaje ya escrito y el artículo de su tipo («la»/«el»; antes, siempre
 * «el»). Sin JavaScript, baja al formulario de contacto de la página.
 */
export function BotonCotizarKit({
  equipo,
  origen,
  anclaContacto,
  className,
}: {
  equipo: { id: number; nombre: string; articulo: string };
  /** Ruta de la página: se guarda con la solicitud. */
  origen: string;
  anclaContacto: string;
  className?: string;
}) {
  return (
    <BotonCotizarMaquina
      maquina={{ nombre: equipo.nombre, articulo: equipo.articulo, equipoId: equipo.id }}
      origen={origen}
      href={`#${anclaContacto}`}
      className={className}
      ariaLabel={`Cotizar ${equipo.nombre}`}
    >
      Cotizar
      <IconArrowRight aria-hidden="true" size={18} stroke={2} />
    </BotonCotizarMaquina>
  );
}
