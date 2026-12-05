# 4. Defectos, riesgos y pendientes

> **Borrador.** Recoge lo encontrado en esta campaña de pruebas (2026-12-01 y 02) y los riesgos ya
> conocidos del proyecto. El histórico completo de defectos corregidos antes de esta campaña se
> añade en la versión final.

## 4.1 Defectos encontrados en esta campaña

| N.º | Gravedad | Defecto                                                                                                                                            | Cómo se encontró                                                             | Estado                             |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------- |
| 1   | Crítica  | Dependencias con avisos de seguridad críticos (detalle en la nota de auditoría, fuera de este repositorio)                                         | Auditoría de dependencias                                                    | Corregido el 2026-12-02 (#647)     |
| 2   | Alta     | Con la versión nueva de Payload, el panel no podía subir imágenes ni documentos                                                                    | Revisión del panel con sesión, en la vista previa, antes de publicar         | Corregido antes de publicar (#647) |
| 3   | Alta     | Con la versión nueva de Payload, las fotos convertidas a WebP quedaban guardadas con 0 bytes                                                       | Revisión del panel con sesión, comparando el fichero servido con su registro | Corregido antes de publicar (#647) |
| 4   | Alta     | Con la versión nueva de Payload, dejaba de actuar el cierre que impide traer archivos de direcciones externas a través del servidor                | Comprobación sin sesión prevista para cada actualización                     | Corregido antes de publicar (#647) |
| 5   | Baja     | La lista de archivos sin registro no entendía la forma nueva de guardar los archivos                                                               | Revisión tras la actualización                                               | Corregido (#652)                   |
| 6   | Baja     | Los importadores de contenido hacían peticiones a las direcciones incrustadas en el HTML que analizaban                                            | Auditoría de dependencias                                                    | Corregido (#652)                   |
| 7   | Baja     | En Contáctanos, a 360 y 390 px, el botón flotante de WhatsApp tapaba el final del enlace a la política de tratamiento de datos                     | Medición de pantallas de este informe                                        | Corregido y comprobado (#653)      |
| 8   | Baja     | En el listado de excavadoras usadas, a 1366 y 1440 px con zoom al 125 %, el botón flotante tapaba la esquina del título de la primera tarjeta      | Medición de pantallas de este informe                                        | Corregido y comprobado (#653)      |
| 9   | Baja     | En «Trabaja con nosotros», a 390 px, el botón flotante tapaba dos enlaces de ciudad de la lista de vacantes al abrir la página                     | Medición de pantallas de este informe                                        | Corregido y comprobado (#654)      |
| 10  | Media    | Accesibilidad: en 4 páginas, botones y enlaces cuyo nombre para lectores de pantalla no incluía el texto visible (WCAG 2.5.3)                      | Comprobación automática con axe                                              | Corregido y comprobado (#658)      |
| 11  | Baja     | Accesibilidad: controles anidados en la animación de Nosotros (WCAG 4.1.2) y una lista mal formada en el carrusel de Servicio técnico (WCAG 1.3.1) | Comprobación automática con axe                                              | Corregido y comprobado (#658)      |

Los defectos 2, 3 y 4 no llegaron al sitio publicado: aparecieron en la vista previa y se
corrigieron antes de publicar la actualización. Ninguno lo detectaban las pruebas automáticas que
había; los tres tienen ahora su prueba.

## 4.2 Defectos abiertos

| N.º | Gravedad | Defecto                                                                                                                                                                                                | Qué falta                                                                                                    |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| 1   | Media    | Avisos de seguridad que quedan tras la segunda actualización (#657, 2026-12-02): 3 altos y 7 moderados, todos de dependencias de terceros (detalle en la nota de auditoría, fuera de este repositorio) | Esperar a que esas dependencias publiquen su arreglo y repetir la auditoría                                  |
| 2   | Baja     | Las imágenes WebP subidas antes del 2026-12-02 pueden tener en su registro un peso distinto del fichero que se sirve                                                                                   | Un script que lo corrija, si se quiere. No afecta a lo que ve el visitante                                   |
| 3   | Media    | En el sitio publicado da 404 la página de compactadores de la marca Dynapac de maquinaria nueva, que existe en el sitio actual y en la vista previa                                                    | Corregido y comprobado el 2026-12-04 (dato corregido en el sitio publicado, anexo E): la página responde 200 |
| 4   | Media    | Accesibilidad: el rojo de la marca sobre gris claro (3,98:1) en enlaces y títulos de 5 páginas, por debajo del 4,5:1 del nivel AA (WCAG 1.4.3)                                                         | Corregido el 2026-12-04 (#671): rojo más oscuro en esos textos; axe, 0 infracciones                          |
| 5   | Media    | Rendimiento en el móvil: el LCP de las cuatro páginas medidas pasa de 2,5 s; en la portada, 4,57 s de mediana (la foto del hero)                                                                       | Analizar la portada en el móvil y repetir la medición con más corridas                                       |

## 4.3 Riesgos residuales

| Riesgo                                                     | Por qué importa                                                                                  | Qué lo resuelve                                                                           |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| El correo de producción no está configurado                | Las solicitudes se guardan, pero nadie recibe aviso: hay que mirarlas en el panel                | Los datos del servidor de correo del cliente, y revisar que el dominio autoriza ese envío |
| El reto contra robots no está activo en el sitio publicado | Los formularios solo tienen las barreras propias (campo trampa, tiempo mínimo, límite de envíos) | Las claves del cliente                                                                    |
| No hay servicio de registro de errores                     | Un fallo en el sitio queda en un registro que se conserva poco tiempo y que nadie recibe         | Contratar y conectar el servicio previsto en la propuesta                                 |
| La analítica (GA4) no está verificada de punta a punta     | No se ha comprobado que las visitas y los eventos llegan a la cuenta del cliente                 | Su identificador y una comprobación con su cuenta                                         |
| Fotos con licencia pendiente o provisionales               | Algunas imágenes del sitio son provisionales hasta que el cliente entregue las suyas             | Las fotos originales del cliente                                                          |
| La política de contenido admite scripts y estilos en línea | Protege menos de lo que parece frente a la inyección de código                                   | Firmar cada script por petición; es un trabajo aparte                                     |
| Un solo navegador probado                                  | Un fallo propio de Safari o de Firefox no se vería                                               | Probar en esos navegadores                                                                |
| El sitio está cerrado a buscadores                         | Es deliberado hasta el lanzamiento; olvidarse de abrirlo dejaría el sitio sin tráfico            | Paso obligatorio del lanzamiento                                                          |

## 4.4 Pendientes del lanzamiento

Los pasos del lanzamiento están en su propio documento. De ellos, afectan a este informe:

1. Congelar la versión y repetir sobre ella las mediciones que aquí dicen «No probado».
2. Configurar el correo y el reto contra robots con los datos del cliente, y probarlos.
3. Sustituir o licenciar las imágenes provisionales.
4. Abrir el sitio a los buscadores y repetir la comprobación de SEO técnico.
5. Cambiar el dominio y comprobar las redirecciones desde las direcciones del sitio actual.
6. Revisar el destino de «Transporte» del menú: hoy lleva a una dirección del dominio actual del
   cliente, que cambia de web con el lanzamiento.
