import { FormularioPublico } from "@/components/forms/FormularioPublico";
import { getFormularioPublico } from "@/lib/queries/getFormularioPublico";
import { turnstileSiteKey } from "@/lib/turnstile";

/**
 * UN FORMULARIO DEL CONSTRUCTOR por su id o su dirección (`slug`) — componente de SERVIDOR para
 * colocarlo donde haga falta: el bloque «Formulario del constructor» de las páginas y la pieza de
 * Puck (tarea 8) usan este mismo componente. Si el formulario no existe o está apagado, no pinta
 * nada. `origen` es la ruta de la página, que se guarda con cada respuesta.
 */
export async function FormularioConstructor({
  formulario,
  origen,
  variante = "plano",
}: {
  formulario: string | number;
  origen: string;
  variante?: "tarjeta" | "plano";
}) {
  const def = await getFormularioPublico(formulario);
  if (!def) return null;
  return (
    <FormularioPublico
      formulario={def}
      origen={origen}
      siteKey={turnstileSiteKey()}
      variante={variante}
    />
  );
}
