import { HOSTS_IMAGEN } from "./reglas";

/**
 * FRAGMENTOS DE EJEMPLO (tanda 27, tarea 4, puntos 9 y 10): los mismos que la guía del editor
 * ofrece para copiar y los que la batería de CI comprueba que se conservan. Si cambian aquí,
 * cambian en `docs/guia-editor.md`.
 */

/** Una imagen de ejemplo de nuestro almacén (no tiene por qué existir: es para las pruebas). */
export const IMAGEN_EJEMPLO = `https://${HOSTS_IMAGEN[0]}/ejemplo-maquina.webp`;

export const REJILLA_TARJETAS = `<section class="tarjetas">
  <h2>Nuestros servicios</h2>
  <div class="rejilla">
    <article class="tarjeta">
      <img src="${IMAGEN_EJEMPLO}" alt="Excavadora trabajando en obra" width="640" height="400">
      <h3>Venta de maquinaria</h3>
      <p>Equipos nuevos y usados de las mejores marcas.</p>
      <a href="/maquinaria-pesada/">Ver maquinaria</a>
    </article>
    <article class="tarjeta">
      <h3>Repuestos</h3>
      <p>Más de 350 modelos con repuestos disponibles.</p>
      <a href="/repuestos-maquinaria-pesada-colombia/">Ver repuestos</a>
    </article>
    <article class="tarjeta">
      <h3>Servicio técnico</h3>
      <p>Taller y técnicos en campo en todo el país.</p>
      <a href="https://wa.me/573000000000">Escríbenos</a>
    </article>
  </div>
</section>`;

export const CSS_TARJETAS = `.rejilla {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--espacio-interno);
}
.tarjeta {
  min-width: 0;
  padding: var(--espacio-interno);
  border: 1px solid #e3e3e3;
  border-radius: 12px;
}
.tarjeta img {
  width: 100%;
  height: auto;
  border-radius: 8px;
}
@media (max-width: 767px) {
  .rejilla {
    grid-template-columns: minmax(0, 1fr);
  }
}`;

export const TABLA = `<table>
  <caption>Horario de atención</caption>
  <thead>
    <tr><th scope="col">Día</th><th scope="col">Horario</th></tr>
  </thead>
  <tbody>
    <tr><td>Lunes a viernes</td><td>7:00 a 17:00</td></tr>
    <tr><td>Sábado</td><td>8:00 a 12:00</td></tr>
  </tbody>
</table>`;

export const LANDING_CAMPANA = `<section class="portada-campana">
  <p class="antetitulo">Jornada de puertas abiertas</p>
  <h2>Conoce la nueva excavadora en nuestra sede</h2>
  <p>Ven el sábado y prueba el equipo con nuestros técnicos. Cupos limitados.</p>
  <pt-boton-whatsapp texto="Reservar por WhatsApp" mensaje="Hola, quiero reservar un cupo para la jornada."></pt-boton-whatsapp>
</section>
<section class="detalle-campana">
  <div class="columna">
    <h2>Qué vas a ver</h2>
    <ul>
      <li>Demostración en campo</li>
      <li>Asesoría de financiación</li>
      <li>Repuestos y servicio técnico</li>
    </ul>
    <pt-youtube id="dQw4w9WgXcQ" titulo="Vídeo de la jornada"></pt-youtube>
  </div>
  <div class="columna">
    <pt-formulario tipo="contacto" titulo="Inscríbete a la jornada" boton="Quiero mi cupo"></pt-formulario>
  </div>
</section>`;

export const CSS_LANDING = `.portada-campana {
  padding: var(--espacio-seccion) var(--espacio-interno);
  border-radius: 16px;
  background: #100f0f;
  color: #ffffff;
  text-align: center;
}
.portada-campana h2 {
  color: #ffffff;
}
.antetitulo {
  color: #ff8a8f;
  font-weight: 700;
}
.detalle-campana {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--espacio-interno);
  margin-top: var(--espacio-seccion);
}
.columna {
  min-width: 0;
}
@media (max-width: 1023px) {
  .detalle-campana {
    grid-template-columns: minmax(0, 1fr);
  }
}`;

export const TEXTO_COLUMNAS = `<section class="dos-columnas">
  <div>
    <h2>Quiénes somos</h2>
    <p>Más de 25 años acompañando proyectos de construcción, minería e infraestructura en Colombia.</p>
  </div>
  <div>
    <h2>Qué ofrecemos</h2>
    <p>Maquinaria, repuestos, lubricantes y servicio técnico, con asesores en todo el país.</p>
  </div>
</section>`;

export const CSS_COLUMNAS = `.dos-columnas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--espacio-interno);
}
@media (max-width: 767px) {
  .dos-columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}`;
