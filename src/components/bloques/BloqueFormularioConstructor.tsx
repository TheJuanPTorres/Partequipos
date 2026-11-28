import { FormularioConstructor } from "@/components/forms/FormularioConstructor";
import type { VistaFormularioConstructor as Datos } from "@/lib/bloques/vista";

import estilos from "./formularioContacto.module.css";

/**
 * BLOQUE «FORMULARIO DEL CONSTRUCTOR» (2026-11-27, tarea 7): un formulario de «Formularios» dentro
 * de una página de «Bloques», con la misma tarjeta que el de contacto. El título visible es el del
 * bloque; el del formulario queda para lectores (`variante="plano"`). Las respuestas llevan la
 * ruta de la página como origen.
 */
export function BloqueFormularioConstructor({
  ancla,
  antetitulo,
  titulo,
  formularioId,
  origen,
}: Datos & { origen: string }) {
  return (
    <section id={ancla ?? undefined} className={estilos.seccion}>
      <div className={estilos.tarjeta}>
        {antetitulo ? (
          <p className={`${estilos.antetitulo} texto-destacado-negrita`}>{antetitulo}</p>
        ) : null}
        {titulo ? <h2 className={`${estilos.titulo} texto-titulo-seccion`}>{titulo}</h2> : null}
        <FormularioConstructor formulario={formularioId} origen={origen} variante="plano" />
      </div>
    </section>
  );
}
