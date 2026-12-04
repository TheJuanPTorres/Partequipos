/**
 * DIAGNÓSTICO del efecto con vídeo (tanda 28, t3; dirección, 2026-12-03): por qué una tarjeta no
 * crece o se queda en la foto (intención cancelada, red detectada como lenta, vídeo que no llega,
 * error de reproducción, reproducción bloqueada). SOLO en desarrollo: en el sitio publicado
 * `diag` no hace nada y el compilador lo elimina.
 */
export const diag: (...datos: unknown[]) => void =
  process.env.NODE_ENV === "production"
    ? () => {}
    : (...datos) => console.warn("[video-tarjeta]", ...datos);
