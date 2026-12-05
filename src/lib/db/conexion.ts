/**
 * HOST Y NOMBRE DE UNA CADENA DE CONEXIÓN, SIN DEJAR SALIR LA CADENA.
 *
 * `new URL(cadena)` con una cadena malformada (una contraseña con caracteres sin escapar, un
 * pegado a medias) lanza `ERR_INVALID_URL`, y ese error lleva la cadena ENTERA en `input`: Node la
 * imprime con la contraseña. Los scripts que reciben la cadena de la base (runbooks de dirección)
 * leen el host con esta función, que nunca lanza.
 */
export function partesDeConexion(
  cadena: string | undefined,
): { host: string; base: string } | null {
  if (!cadena) return null;
  try {
    const u = new URL(cadena);
    return { host: u.hostname, base: u.pathname.slice(1) };
  } catch {
    return null;
  }
}

/** El host para imprimir: el de la cadena, o un aviso sin la cadena. */
export function hostParaMostrar(cadena: string | undefined): string {
  if (!cadena) return "(sin cadena de conexión)";
  return partesDeConexion(cadena)?.host || "(cadena de conexión no válida; no se imprime)";
}
