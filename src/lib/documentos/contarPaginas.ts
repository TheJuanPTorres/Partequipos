/**
 * CUÁNTAS PÁGINAS TIENE UN PDF, sin pdf.js (vista previa del panel, tanda 27 t5). Para los
 * documentos que aún no tienen sus «Páginas como imágenes»: con ellas, el número es su cuenta.
 *
 * Un PDF guarda el total en el nodo raíz del árbol de páginas: `/Type /Pages … /Count N`. Los
 * nodos intermedios llevan la cuenta de su rama, así que el total es la MAYOR. En los PDF 1.5+
 * esos objetos pueden ir comprimidos dentro de un «object stream» (`/Type /ObjStm`, Flate): se
 * descomprimen con `DecompressionStream`, que traen el navegador y Node. Si no se encuentra
 * (PDF cifrado, otro filtro), `null`: la ventana dice que no se pudo contar, nunca un número
 * inventado.
 */

const NODO_DE_PAGINAS = /\/Type\s*\/Pages\b/g;
const CUENTA = /\/Count\s+(\d+)/;
/** Un PDF con más objetos comprimidos que esto no se sigue descomprimiendo. */
const MAX_FLUJOS = 400;

const latin1 = (bytes: Uint8Array): string => {
  let texto = "";
  const TROZO = 0x8000;
  for (let i = 0; i < bytes.length; i += TROZO) {
    texto += String.fromCharCode(...bytes.subarray(i, i + TROZO));
  }
  return texto;
};

/** Hasta dónde se mira alrededor de un nodo: su diccionario no es más largo. */
const VENTANA = 20_000;

/**
 * El `<<` que abre (sentido −1) o el `>>` que cierra (sentido 1) el diccionario que contiene
 * `desde`, contando los que se abren y cierran por el camino. −1 si no se encuentra.
 */
function limite(texto: string, desde: number, sentido: 1 | -1): number {
  const propio = sentido === 1 ? ">>" : "<<";
  const ajeno = sentido === 1 ? "<<" : ">>";
  let anidados = 0;
  const fin =
    sentido === 1 ? Math.min(texto.length - 1, desde + VENTANA) : Math.max(0, desde - VENTANA);
  for (let i = desde; sentido === 1 ? i < fin : i >= fin; i += sentido) {
    const par = texto.slice(i, i + 2);
    if (par === ajeno) {
      anidados++;
      i += sentido;
    } else if (par === propio) {
      if (anidados === 0) return i;
      anidados--;
      i += sentido;
    }
  }
  return -1;
}

/** La mayor cuenta entre los nodos `/Type /Pages` de un texto de objetos PDF. */
export function mayorCuenta(texto: string): number | null {
  let mayor: number | null = null;
  for (const hallazgo of texto.matchAll(NODO_DE_PAGINAS)) {
    // El diccionario del nodo, saltando los diccionarios que lleve dentro (`/Resources << … >>`).
    const desde = limite(texto, hallazgo.index, -1);
    const hasta = limite(texto, hallazgo.index, 1);
    if (desde < 0 || hasta < 0) continue;
    const cuenta = CUENTA.exec(texto.slice(desde, hasta))?.[1];
    if (cuenta && (mayor === null || Number(cuenta) > mayor)) mayor = Number(cuenta);
  }
  return mayor;
}

async function inflar(bytes: Uint8Array): Promise<string | null> {
  if (typeof DecompressionStream === "undefined") return null;
  try {
    const flujo = new Blob([bytes as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream("deflate"));
    // Trozo a trozo: tras los datos suele ir un salto de línea antes de `endstream`, y el
    // descompresor lo da por error al final. Lo ya descomprimido vale.
    const lector = flujo.getReader();
    let texto = "";
    try {
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        texto += latin1(value);
      }
    } catch {
      // Lo de después del final de los datos comprimidos.
    }
    return texto || null;
  } catch {
    return null;
  }
}

export async function contarPaginasPdf(bytes: Uint8Array): Promise<number | null> {
  const texto = latin1(bytes);
  if (!texto.startsWith("%PDF-")) return null;
  const directa = mayorCuenta(texto);
  if (directa !== null) return directa;

  let mayor: number | null = null;
  let flujos = 0;
  const OBJETO_COMPRIMIDO = /\/Type\s*\/ObjStm\b/g;
  for (const hallazgo of texto.matchAll(OBJETO_COMPRIMIDO)) {
    if (++flujos > MAX_FLUJOS) break;
    const inicio = texto.indexOf("stream", hallazgo.index);
    if (inicio < 0) continue;
    // Tras `stream` va un salto de línea (CRLF o LF) y los bytes.
    let desde = inicio + "stream".length;
    if (texto[desde] === "\r") desde++;
    if (texto[desde] === "\n") desde++;
    const hasta = texto.indexOf("endstream", desde);
    if (hasta < 0) continue;
    const contenido = await inflar(bytes.subarray(desde, hasta));
    const cuenta = contenido ? mayorCuenta(contenido) : null;
    if (cuenta !== null && (mayor === null || cuenta > mayor)) mayor = cuenta;
  }
  return mayor;
}
