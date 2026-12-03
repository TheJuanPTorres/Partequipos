/**
 * Nombre accesible de un control que tiene texto a la vista (WCAG 2.5.3, «la etiqueta en el
 * nombre»): quien maneja la página con la voz dice lo que VE, así que el nombre accesible tiene
 * que contener ese texto.
 *
 * Devuelve el nombre completo si ya contiene el texto visible; si no, el nombre completo seguido
 * del texto visible. Sin texto visible, el nombre completo tal cual.
 *
 *   nombreConTextoVisible("Ver video", "Ver el vídeo de EMT SAS")
 *   → "Ver el vídeo de EMT SAS: Ver video"
 */
export function nombreConTextoVisible(
  textoVisible: string | null | undefined,
  nombreCompleto: string,
): string {
  const visible = (textoVisible ?? "").replace(/\s+/g, " ").trim();
  const completo = nombreCompleto.replace(/\s+/g, " ").trim();
  if (!visible) return completo;
  if (!completo) return visible;
  if (comparable(completo).includes(comparable(visible))) return completo;
  return `${completo}: ${visible}`;
}

/** Como compara axe: sin mayúsculas y con los espacios seguidos como uno. */
const comparable = (texto: string) => texto.toLowerCase().replace(/\s+/g, " ").trim();
