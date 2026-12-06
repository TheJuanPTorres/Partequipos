import { Aviso } from "./Aviso";

/**
 * Nota en «Cabecera y menú», justo encima de «Enlaces del menú» (2026-12-06, Juan Pablo): por qué
 * «Transporte» lleva al inicio e «Industrial» está oculto, y qué cambiar cuando tengan su página.
 * Campo `ui` de servidor: no guarda nada ni cambia el esquema. Texto de Juan Pablo, tal cual.
 */
export default function AvisoEnlacesMenu() {
  return (
    <Aviso tono="info">
      <p>
        <strong>Transporte</strong> lleva al inicio e <strong>Industrial</strong> está oculto porque
        aún no tienen página propia. Cuando la tengan, cambia aquí su <strong>Enlace</strong>{" "}
        (dirección completa con https:// si es otro sitio) y, en <strong>Industrial</strong>, marca{" "}
        <strong>Mostrar en el menú</strong>.
      </p>
    </Aviso>
  );
}
