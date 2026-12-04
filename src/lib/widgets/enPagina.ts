import { acotarAlto, ALTO_INICIAL_POR_DEFECTO, nombreWidgetValido, rutaWidget } from "./aislado";

/** Lo que la página necesita para pintar un widget: el iframe, no su código. */
export type WidgetEnPagina = {
  nombre: string;
  titulo: string;
  altoInicial: number;
  src: string;
};

type Fila = {
  nombre?: string | null;
  titulo?: string | null;
  altoInicial?: number | null;
};

/** Los widgets de una página, listos para `WidgetAislado` (sin su HTML, CSS ni JS). */
export function widgetsDePagina(
  slugPagina: string,
  filas: readonly (Fila | null | undefined)[] | null | undefined,
): WidgetEnPagina[] {
  return (filas ?? []).flatMap((f) =>
    f && nombreWidgetValido(f.nombre) && f.titulo?.trim()
      ? [
          {
            nombre: f.nombre,
            titulo: f.titulo.trim(),
            altoInicial: acotarAlto(f.altoInicial) ?? ALTO_INICIAL_POR_DEFECTO,
            src: rutaWidget(slugPagina, f.nombre),
          },
        ]
      : [],
  );
}
