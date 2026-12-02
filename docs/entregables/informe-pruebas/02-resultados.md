# 2. Resultados por tipo de prueba

> **Borrador con huecos a la vista.** Cada apartado dice qué se midió, cuándo y sobre qué versión.
> Lo que todavía no se ha medido sobre esta versión dice «No probado» y qué falta para medirlo.

## 2.1 Funcional

Medido el 2026-12-02 en `main`, commit `c61c573b`.

| Comprobación                                                                                | Resultado                                                |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Pruebas unitarias y guardarraíles                                                           | **2.866 de 2.866** pasan, en 679 grupos; ninguna omitida |
| Tipos (TypeScript en modo estricto), estilo de código y formato                             | Sin errores                                              |
| El esquema que declara el código coincide con las migraciones                               | Sí                                                       |
| Las 139 migraciones se aplican sobre una base vacía y la dejan con la estructura esperada   | Sí                                                       |
| Prueba de humo del despliegue publicado (panel, API cerrada, sitemap, portada, redirección) | Pasa                                                     |
| Suite de aceptación con navegador                                                           | 23 de 24 flujos pasan; 1 no probado (capítulo 5)         |

No probado: los tres flujos del panel de la suite, y el recorrido completo del sitio publicado
enlace a enlace sobre esta versión.

## 2.2 Formularios y correo

Medido el 2026-12-02 en la vista previa de `c61c573b`, con el formulario de contacto.

| Comprobación                                                                                                        | Resultado                                                                                         |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Un correo mal escrito y la casilla de autorización sin marcar: avisa junto al campo, no envía y conserva lo escrito | Pasa (W14)                                                                                        |
| Envío válido: confirmación «Recibimos tu solicitud», con el foco en ella                                            | Pasa (W15)                                                                                        |
| La solicitud queda guardada                                                                                         | Sí: una fila de prueba en la base de la vista previa                                              |
| El campo trampa contra robots no se ve ni se alcanza con el teclado                                                 | Pasa (W17)                                                                                        |
| Un envío instantáneo se rechaza con el aviso «Enviaste el formulario demasiado rápido»                              | Pasa (W17)                                                                                        |
| En la vista previa, los avisos van solo al buzón de pruebas, nunca al cliente ni al visitante                       | Comprobado en el código y en sus pruebas unitarias                                                |
| El aviso por correo sale                                                                                            | **No probado** por script                                                                         |
| El aviso llega al buzón                                                                                             | **No probado**: lo confirma quien lee el buzón de pruebas                                         |
| Límite de envíos seguidos desde una misma conexión                                                                  | **No probado** en esta campaña                                                                    |
| Los demás formularios (ventana «Cotizar» y hoja de vida) enviados de punta a punta                                  | **No probado** en esta campaña: de «Cotizar» solo se comprobó que la ventana abre con el producto |

## 2.3 Pantallas (responsive)

**No probado sobre esta versión.** El proyecto tiene una comprobación de desbordes que abre cada
plantilla a 360, 390, 430, 768, 820, 1024, 1180, 1280, 1366, 1440, 1920, 2560 y 3840 px y con
zoom del 80 al 200 %, y busca texto cortado, elementos que se solapan y contenido tapado. No se ha
ejecutado en esta campaña. Para el informe final se ejecuta por tandas y se añade la tabla de
plantilla por ancho.

Lo único medido hoy: el menú móvil a 390 px (W03, pasa).

## 2.4 Accesibilidad

**Evaluación completa: No probada sobre esta versión.** El informe final seguirá la metodología
WCAG-EM del W3C, con este esquema:

1. **Alcance:** todo el sitio público y el panel; objetivo, WCAG 2.1 nivel AA.
2. **Exploración:** las plantillas del sitio y sus funciones esenciales.
3. **Muestra:** una página por plantilla, las funciones esenciales (buscar, filtrar, cotizar,
   enviar un formulario) y una parte elegida al azar.
4. **Auditoría:** comprobación automática de cada página de la muestra y recorrido con teclado.
5. **Resultado:** conforme o no conforme por criterio, con las excepciones aceptadas.

Lo medido hoy, que es solo una parte del punto 4:

| Comprobación                                                                            | Resultado       |
| --------------------------------------------------------------------------------------- | --------------- |
| El megamenú se abre con el teclado, el foco entra en él, Esc lo cierra y el foco vuelve | Pasa (W02)      |
| El menú móvil anuncia si está abierto y se cierra con Esc                               | Pasa (W03)      |
| Las ventanas de «Cotizar» y de productos se cierran con Esc                             | Pasa (W12, W13) |
| La confirmación del formulario recibe el foco                                           | Pasa (W15)      |
| Los errores del formulario se marcan en el campo y se anuncian                          | Pasa (W14)      |
| Comprobación automática (axe) por página                                                | **No probado**  |
| Lector de pantalla                                                                      | **No probado**  |

Excepción ya aceptada por dirección: el antetítulo rojo de la portada sobre gris tiene un
contraste de 3,98:1, por debajo del 4,5:1 que pide el nivel AA.

## 2.5 Rendimiento

**No probado sobre esta versión.** El método acordado es Lighthouse 13.4.1 en móvil y en
escritorio, con tres corridas válidas por plantilla y la mediana y el rango de cada una. Las
cifras de mediciones anteriores no se citan aquí: son de otras versiones.

## 2.6 SEO técnico

Medido el 2026-12-02 en la vista previa y en el sitio publicado de `c61c573b`.

| Comprobación                                                                                             | Resultado                                       |
| -------------------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| El sitemap responde                                                                                      | Sí (prueba de humo)                             |
| Un listado filtrado lleva la canónica sin filtros y no se indexa                                         | Pasa (W07)                                      |
| Otra forma de escribir el mismo filtro redirige a la canónica                                            | Pasa (W07)                                      |
| La página de resultados de búsqueda no se indexa                                                         | Pasa (W05)                                      |
| Fichas de maquinaria nueva y usada con datos estructurados de producto                                   | Pasa (W09, W10)                                 |
| Artículo del blog con datos estructurados de artículo                                                    | Pasa (W21)                                      |
| Una dirección inexistente responde 404                                                                   | Pasa (W22)                                      |
| Redirecciones 301 en el sitio publicado                                                                  | 3 de 3 comprobadas (W23)                        |
| Las redirecciones guardadas apuntan a páginas que existen                                                | Lo vigila una prueba de la integración continua |
| Recorrido de todas las direcciones del sitemap (título, descripción, canónica, un solo título principal) | **No probado** sobre esta versión               |

**El sitio está cerrado a los buscadores a propósito.** Mientras conviva con el sitio actual del
cliente, todas sus páginas piden no ser indexadas, para no competir con él ni duplicar su
contenido. Por eso una auditoría de SEO externa dará hoy una nota baja en ese punto: no es un
defecto. El cierre se levanta el día del lanzamiento con un solo ajuste de configuración, y
entonces hay que repetir esta comprobación.

## 2.7 Seguridad

Medido el 2026-12-02 en el sitio publicado y en la vista previa de `c61c573b`.

| Comprobación                                                                    | Resultado                                                 |
| ------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Política de seguridad de contenido aplicada (no solo en modo informe)           | Presente en la portada y en el acceso al panel            |
| `Strict-Transport-Security`                                                     | `max-age=31536000`                                        |
| `X-Frame-Options`                                                               | `SAMEORIGIN`                                              |
| `X-Content-Type-Options`                                                        | `nosniff`                                                 |
| `Referrer-Policy`                                                               | `strict-origin-when-cross-origin`                         |
| `Permissions-Policy`                                                            | Cámara, micrófono, ubicación, pagos y USB desactivados    |
| `/.well-known/security.txt`                                                     | Responde                                                  |
| La API no se puede leer sin sesión                                              | Responde 403                                              |
| Un archivo no se puede traer desde una dirección externa a través del servidor  | Rechazado (400) en imágenes y vídeos                      |
| El recorte de imágenes por la API está cerrado                                  | Rechazado (400)                                           |
| La vista rápida y la vista previa de archivos del panel no dan datos sin sesión | Responden 403                                             |
| Antispam del formulario                                                         | Ver 2.2                                                   |
| Reto contra robots (Turnstile) en el sitio publicado                            | **No activo**: faltan las claves del cliente (capítulo 4) |

Dependencias, con `npm audit` sobre `main` el 2026-12-02:

| Gravedad | Avisos | Qué son                                                    |
| -------- | ------ | ---------------------------------------------------------- |
| Crítica  | 1      | Un grupo de avisos de una dependencia; analizado uno a uno |
| Alta     | 5      | Analizados uno a uno; riesgo bajo en nuestro uso           |
| Moderada | 13     | Sin analizar uno a uno                                     |

El 2026-12-01 había 31 avisos, 3 de ellos críticos; la actualización del 2026-12-02 cerró los que
aplicaban al sitio. Lo que queda se cierra con la siguiente actualización de Next.js y Payload,
pendiente de decisión. Qué aviso aplica y cuál no está en la nota de auditoría, que se guarda
fuera de este repositorio.

Dos límites conocidos de la política de contenido: admite scripts y estilos en línea
(`'unsafe-inline'`), y `Strict-Transport-Security` no incluye los subdominios. Están en el
capítulo 4.

## 2.8 Migración de contenido

**No probado en esta campaña.** El informe final llevará el recuento antes (las 648 direcciones
medidas en el sitio actual del cliente y sus inventarios) y después (por colección y por tipo de
dirección en el sitio nuevo), con cada diferencia explicada.
