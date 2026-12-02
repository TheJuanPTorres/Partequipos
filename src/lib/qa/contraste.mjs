/**
 * Contraste entre dos colores (WCAG 2.x), para las revisiones del panel con navegador.
 *
 * En JS sin tipos porque lo importa `scripts/qa/revision-panel.mjs`. El navegador entrega
 * cada color como sus cuatro canales (`[r, g, b, a]`, de 0 a 255); aquí no se interpreta
 * texto de CSS: así da igual que Chrome devuelva `rgb()`, `rgba()`, `oklch()` o `color()`.
 */

/** Luminancia relativa de un color opaco. */
export function luminancia([r, g, b]) {
  const lineal = (n) => {
    const c = n / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b);
}

/** Un color con transparencia, visto sobre un fondo opaco. */
export function sobre([r, g, b, a = 255], fondo) {
  const alfa = a / 255;
  return [r, g, b].map((canal, i) => Math.round(canal * alfa + fondo[i] * (1 - alfa)));
}

/**
 * Contraste del texto con su fondo, con dos decimales y truncado (de 1 a 21). El texto puede llevar
 * transparencia: se mezcla con el fondo. El fondo tiene que ser opaco; sin fondo, o con uno
 * transparente, devuelve 0, que nunca pasa un mínimo: no se da por bueno lo que no se midió.
 */
export function contraste(texto, fondo) {
  if (!Array.isArray(texto) || !Array.isArray(fondo)) return 0;
  if (texto.length < 3 || fondo.length < 3) return 0;
  if ((fondo[3] ?? 255) < 250) return 0;
  const [x, y] = [luminancia(sobre(texto, fondo)), luminancia(fondo)];
  // Truncado, no redondeado: un 4,48 no puede pasar por 4,5.
  return Math.floor(((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)) * 100) / 100;
}
