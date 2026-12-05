# 7. Conclusión y recomendación de salida

> **Provisional.** Esta conclusión es la del 2026-12-02 y cambia con las mediciones que faltan.

## 7.1 Qué se puede afirmar hoy

- El código de `main` pasa sus 2.866 pruebas, y el esquema de la base coincide con sus migraciones.
- Los 23 flujos de la suite de aceptación que se pudieron ejecutar pasan en la vista previa.
- El sitio publicado responde bien tras la actualización de seguridad del 2026-12-02, con sus
  cabeceras de seguridad y la API cerrada.
- En 294 medidas de pantalla (14 páginas, de 360 a 3840 px y con zoom del 80 al 200 %) hubo 4 con
  fallo, de 2 problemas leves con el botón flotante de WhatsApp. Los dos están corregidos y
  comprobados (#653). Uno más del mismo tipo, leve, en una página que no estaba entre las 14,
  también está corregido y comprobado (#654).
- Los defectos graves de esta campaña se encontraron en la vista previa y se corrigieron antes de
  llegar al sitio publicado.

## 7.2 Qué no se puede afirmar todavía

- Que cumple WCAG 2.1 AA: la comprobación automática encontró 4 reglas incumplidas y las 4 están
  corregidas (la última, el contraste, el 2026-12-04), pero falta la evaluación completa (teclado,
  lector de pantalla).
- Que el rendimiento en el móvil es bueno: en las 4 páginas medidas el LCP pasa de 2,5 s (4,57 s en
  la portada). En escritorio sí: las 4, por encima de 95.
- Que funciona en Safari y en Firefox.
- Que los avisos por correo llegan.
- Que el contenido migrado está completo: 649 de las 650 direcciones del sitio actual responden en
  el sitio publicado con su página o su redirección (la otra es una página de prueba, que no se
  migra; la página de Dynapac que daba 404 se corrigió el 2026-12-04), y los recuentos de artículos, modelos y unidades
  usadas cuadran en la vista previa; pero no se ha comparado el contenido de cada página con su
  original ni se ha contado en la base del sitio publicado.
- El resultado de 14 de los 35 puntos del QA externo: el PDF recibido no los trae. De los 21 que
  sí trae, queda 1 abierto en parte (el 9, datos del catálogo del cliente) y 4 por comprobar con navegador.

## 7.3 Recomendación

**Hoy: no apto para el lanzamiento.** No por los defectos encontrados, que están corregidos, sino
por lo que falta por medir y por configurar.

Condiciones para pasar a «apto»:

1. Medir sobre la versión congelada lo que aquí dice «No probado».
2. Configurar y probar el correo y el reto contra robots.
3. Cerrar o aceptar por escrito los puntos del QA externo que queden abiertos.
4. ~~Decidir el contraste del rojo de la marca.~~ Hecho el 2026-12-04 (#671).
5. Hacer la prueba con usuarios del capítulo 6 y resolver lo que salga con gravedad alta.
