/**
 * BUSCAR UN PRODUCTO en el panel «Ver productos» de repuestos (tanda 27): sin distinguir
 * mayúsculas ni tildes, por PALABRAS: cada palabra escrita tiene que aparecer en el nombre, en
 * cualquier orden («aceite filtro» encuentra «Filtro de aceite»). Vacío, todos. Puro.
 */
export function palabrasDeBusqueda(texto: string): string[] {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

export function coincideProducto(nombre: string, consulta: string): boolean {
  const q = palabrasDeBusqueda(consulta);
  if (q.length === 0) return true;
  const clave = ` ${palabrasDeBusqueda(nombre).join(" ")}`;
  return q.every((p) => clave.includes(p));
}
