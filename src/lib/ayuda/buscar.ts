import { normalizar, type Apartado } from "./manual";

export type Resultado = Apartado & { fragmento: string };

/**
 * BUSCADOR DE LA AYUDA (tanda 31, T7). En el servidor, sobre los apartados del manual: un
 * apartado vale si contiene TODAS las palabras (sin tildes ni mayúsculas, de 2 letras o más);
 * primero los que las tienen en el título. Devuelve un fragmento alrededor de la primera.
 */
export function buscarEnManual(apartados: Apartado[], consulta: string, max = 30): Resultado[] {
  const palabras = normalizar(consulta)
    .split(/\s+/)
    .filter((p) => p.length >= 2)
    .slice(0, 8);
  if (!palabras.length) return [];
  const encontrados: { r: Resultado; puntos: number }[] = [];
  for (const a of apartados) {
    const titulo = normalizar(a.titulo);
    const texto = normalizar(a.texto);
    if (!palabras.every((p) => titulo.includes(p) || texto.includes(p))) continue;
    const puntos = palabras.filter((p) => titulo.includes(p)).length;
    encontrados.push({ r: { ...a, fragmento: fragmento(a.texto, texto, palabras) }, puntos });
  }
  return encontrados
    .sort((x, y) => y.puntos - x.puntos)
    .slice(0, max)
    .map((e) => e.r);
}

/** ~160 letras del texto alrededor de la primera palabra encontrada. */
function fragmento(original: string, normal: string, palabras: string[]): string {
  const limpio = original.replace(/\s+/g, " ").trim();
  const posiciones = palabras
    .map((p) => normal.replace(/\s+/g, " ").indexOf(p))
    .filter((i) => i >= 0);
  const en = posiciones.length ? Math.min(...posiciones) : 0;
  const desde = Math.max(0, en - 60);
  const corte = limpio.slice(desde, desde + 160).trim();
  return `${desde > 0 ? "…" : ""}${corte}${desde + 160 < limpio.length ? "…" : ""}`;
}
