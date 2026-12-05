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

**Prueba manual del panel publicado** (2026-12-03, con sesión, por el responsable del proyecto;
después de la segunda actualización de seguridad, #657, y del #659). Es una comprobación a mano,
sin script ni capturas en este informe.

| Comprobación                                 | Resultado |
| -------------------------------------------- | --------- |
| Abrir y guardar la ficha de una unidad usada | Funciona  |
| «Nombre · Marca» en el desplegable de tipos  | Funciona  |
| Subir una foto                               | Funciona  |
| Editor de texto en modo «Código»             | Funciona  |
| Subir un PDF                                 | Pendiente |
| Campo «Vídeo de la tarjeta»                  | Pendiente |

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

Medido el 2026-12-02 en la vista previa de `c61c573b`, con la comprobación de desbordes del
proyecto. Abre cada página ya pintada en Chrome, a cada ancho y zoom, y busca cuatro cosas: que la
página no sea más ancha que la ventana, texto o botones cortados, enlaces o botones tapados por el
botón flotante de WhatsApp, y textos que se pisan.

**Resultado: 294 medidas, 290 sin fallos y 4 con fallo, que son 2 problemas distintos.**

| Vistas                                   | Páginas | Medidas | Con fallo |
| ---------------------------------------- | ------- | ------- | --------- |
| 360, 390 y 430 px                        | 14      | 42      | 2         |
| 768, 820, 1024 y 1180 px                 | 14      | 56      | 0         |
| 1280, 1366 y 1440 px                     | 14      | 42      | 0         |
| 1920, 2560 y 3840 px                     | 14      | 42      | 0         |
| 1366 px con zoom al 80, 125, 150 y 200 % | 14      | 56      | 1         |
| 1440 px con zoom al 80, 125, 150 y 200 % | 14      | 56      | 1         |
| **Total**                                |         | **294** | **4**     |

Las 14 páginas son una por plantilla principal: portada, Nosotros, Contáctanos, el índice de tipos
de maquinaria nueva y una ficha, el índice de usada, un listado y una ficha, el índice de
repuestos y una marca, lubricantes y su marca, Servicio técnico y el blog.

Los dos problemas, los dos del mismo tipo (algo queda debajo del botón flotante de WhatsApp al
abrir la página, sin haberse desplazado):

| Página                        | Dónde                            | Qué pasa                                                                                                    | Gravedad                                           |
| ----------------------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Contáctanos                   | 360 y 390 px                     | El botón tapa el final del enlace a la política de tratamiento de datos, junto a la casilla de autorización | Baja: al desplazar la página el enlace queda libre |
| Listado de excavadoras usadas | 1366 y 1440 px con zoom al 125 % | El botón tapa la esquina del título de la primera tarjeta                                                   | Baja: al desplazar queda libre                     |

**Los dos están corregidos y comprobados** (#653, publicado el 2026-12-02 en `6ece51e6`). El botón
sube lo justo cuando cae sobre la casilla de autorización o sobre la primera tarjeta del listado; no
cambia de sitio ni de tamaño. Vuelto a medir en la vista previa del cambio: los 4 casos y una
muestra de otras páginas a 360, 390 y 1440 px y con zoom al 125 %, 20 medidas sin fallos. La
primera versión del arreglo hacía que el botón, al subir, cayera sobre el control «Ver en rejilla»;
lo detectó esta misma medición y se corrigió antes de publicar.

Al medir la muestra apareció un caso nuevo, en una página que no estaba entre las 14: en «Trabaja
con nosotros», a 390 px, el botón tapa dos enlaces de ciudad de la lista de vacantes al abrir la
página. Ya ocurría antes del cambio (medido también sin él). **Corregido y comprobado** (#654, publicado el
2026-12-02 en `a09105f1`): la lista de ciudades lleva la misma marca y el botón la esquiva. Vuelto
a medir en la vista previa del cambio a 360 y 390 px: 2 medidas sin fallos.

Ningún caso de página más ancha que la ventana, de texto cortado ni de textos que se pisan.

Límites de esta medición:

- Son 14 páginas, una por plantilla: no prueba las demás páginas de cada plantilla.
- Los anchos y el zoom se simulan en Chrome de escritorio; no hay dispositivos reales.
- El panel de administración no entra en esta comprobación.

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

| Comprobación                                                                            | Resultado                                            |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| El megamenú se abre con el teclado, el foco entra en él, Esc lo cierra y el foco vuelve | Pasa (W02)                                           |
| El menú móvil anuncia si está abierto y se cierra con Esc                               | Pasa (W03)                                           |
| Las ventanas de «Cotizar» y de productos se cierran con Esc                             | Pasa (W12, W13)                                      |
| La confirmación del formulario recibe el foco                                           | Pasa (W15)                                           |
| Los errores del formulario se marcan en el campo y se anuncian                          | Pasa (W14)                                           |
| Comprobación automática (axe) por página                                                | **28 medidas sin infracciones** tras el #671 (abajo) |
| Lector de pantalla                                                                      | **No probado**                                       |

**Comprobación automática con axe** (2026-12-02, 03 y 04, sitio publicado; axe-core 4.14.1 con las
reglas de WCAG 2.1 A y AA; `scripts/qa/axe.mjs`). Las 14 páginas de la muestra, cada una a 1440 y
a 390 px, sin sesión: 28 medidas.

**Primera medición** (despliegue de `fc6c2f13`): 14 medidas con alguna infracción, en 7 páginas, de
4 reglas.

| Regla de axe                                     | Criterio | Elementos | Páginas | Qué pasaba                                                                                                                                                                                                 | Estado                        |
| ------------------------------------------------ | -------- | --------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| El nombre accesible no contiene el texto visible | 2.5.3    | 22        | 4       | El botón del vídeo del testimonio, las tarjetas de marcas aliadas de Nosotros y las tarjetas de tipo de la marca de repuestos tenían un nombre para lectores de pantalla que no incluía el texto que se ve | Corregido y comprobado (#658) |
| Controles interactivos anidados                  | 4.1.2    | 2         | 1       | En Nosotros, la animación del mapa era una imagen que contenía su botón de pausa                                                                                                                           | Corregido y comprobado (#658) |
| Lista con hijos que no son elementos de lista    | 1.3.1    | 2         | 1       | En Servicio técnico, la pista del carrusel de vídeos                                                                                                                                                       | Corregido y comprobado (#658) |
| Contraste insuficiente                           | 1.4.3    | 19        | 5       | El rojo de la marca sobre gris claro da 3,98:1 y el nivel AA pide 4,5:1                                                                                                                                    | Corregido y comprobado (#671) |

**Después del arreglo** (despliegue de `b0ea23b3`, las mismas 28 medidas; se volvieron a medir las
5 páginas tocadas): **19 medidas sin infracciones y 9 con una sola regla, el contraste**, en 5
páginas. Son 19 elementos: el enlace a la política de datos de los formularios (Contáctanos, la
ficha de usada y la marca de repuestos), los enlaces y el antetítulo de Nosotros y los títulos de
los pasos de Servicio técnico en el móvil.

**Después del #671** (2026-12-04). Los textos rojos pequeños sobre fondo claro pasan a un rojo algo
más oscuro, `#d41f27`: 4,58:1 sobre el gris de sección y 5,22:1 sobre blanco. Botones, bloques,
diagonales, iconos y logo siguen en el rojo de la marca.

| Medición            | Dónde                                                                        | Resultado                                    |
| ------------------- | ---------------------------------------------------------------------------- | -------------------------------------------- |
| Antes (sin el #671) | Sitio publicado, las 14 páginas                                              | 19 elementos de contraste en 9 de 28 medidas |
| Después             | 7 páginas en la vista previa del #671 y 7 en el sitio publicado (`b054241d`) | **0 infracciones en las 28 medidas**         |

Las 7 páginas medidas en la vista previa no se repitieron después sobre el sitio publicado; el
código es el mismo. La evidencia está en la carpeta de entregables del proyecto, fuera de este
repositorio: `informes/2026-12-04-axe-671/`.

El arreglo del #658 no cambia el aspecto: los elementos tocados miden lo mismo antes y después, a 1440 y a
390 px, y la medición de pantallas de esas páginas no dio fallos.

Cómo leerlo:

- **El contraste queda corregido en esos textos** (#671). Botones, bloques e iconos siguen en el
  rojo de la marca.
- axe solo comprueba lo que se puede comprobar con reglas. Que una página no tenga infracciones
  **no** quiere decir que cumpla WCAG 2.1 AA: faltan el recorrido completo con teclado, el lector
  de pantalla y los estados que solo aparecen al usar la página (ventanas, errores, menús).
- Se midió la página recién cargada y recorrida de arriba abajo, sin abrir ventanas ni menús.

Excepción ya aceptada por dirección: el antetítulo rojo de la portada sobre gris tiene un
contraste de 3,98:1, por debajo del 4,5:1 que pide el nivel AA.

## 2.5 Rendimiento

**Medido el 2026-12-02 en el sitio publicado** (despliegue de `fc6c2f13`), con Lighthouse 13.4.1
por línea de comandos, solo la categoría de rendimiento, con la red y el procesador simulados que
trae cada perfil. Cuatro páginas, tres corridas válidas por página y perfil (24 en total, ninguna
con error), alternando móvil y escritorio. Cada cifra es la **mediana** y, entre paréntesis, el
rango.

**Móvil**

| Página                        | Rendimiento | LCP                | FCP    | Bloqueo (TBT)    | CLS   | Qué es el LCP                 |
| ----------------------------- | ----------- | ------------------ | ------ | ---------------- | ----- | ----------------------------- |
| Portada                       | 80 (74–84)  | 4,57 s (3,73–4,57) | 1,75 s | 195 ms (187–350) | 0,000 | La foto de fondo del hero     |
| Listado de excavadoras usadas | 87 (80–92)  | 2,77 s (2,43–2,89) | 1,46 s | 348 ms (249–572) | 0,000 | La foto de la primera tarjeta |
| Ficha de equipo nuevo         | 93 (91–93)  | 3,01 s (3,00–3,01) | 1,43 s | 146 ms (136–186) | 0,000 | La foto de la cabecera        |
| Contáctanos                   | 92 (90–93)  | 2,89 s (2,86–2,91) | 1,47 s | 213 ms (134–259) | 0,000 | El título de la página        |

**Escritorio**

| Página                        | Rendimiento   | LCP                | FCP    | Bloqueo (TBT) | CLS   | Qué es el LCP                 |
| ----------------------------- | ------------- | ------------------ | ------ | ------------- | ----- | ----------------------------- |
| Portada                       | 96 (96–97)    | 1,23 s (1,18–1,24) | 0,49 s | 2 ms          | 0,000 | La foto de fondo del hero     |
| Listado de excavadoras usadas | 100 (100–100) | 0,64 s (0,63–0,64) | 0,41 s | 2 ms          | 0,003 | La foto de la primera tarjeta |
| Ficha de equipo nuevo         | 99 (99–99)    | 0,78 s (0,75–0,79) | 0,40 s | 6 ms          | 0,001 | La foto de la cabecera        |
| Contáctanos                   | 100 (100–100) | 0,68 s (0,68–0,73) | 0,41 s | 0 ms          | 0,002 | La foto de la página          |

Cómo leerlo:

- **Escritorio:** las cuatro páginas, por encima de 95.
- **Móvil:** el LCP de las cuatro pasa de 2,5 s, el límite que Google da por «bueno». La portada es
  la más lenta (4,57 s de mediana) y la que más varía; su LCP es la foto del hero. Está en los
  defectos abiertos.
- **Nada se mueve al cargar:** el CLS es prácticamente cero en todo.
- **Límites.** Tres corridas dan una mediana poco estable: en la portada móvil hubo 10 puntos
  entre la mejor y la peor. Se midió desde un solo equipo, con poca memoria libre. Son 4 páginas
  de 14 plantillas. Y es una medición de laboratorio: no hay datos de visitantes reales, porque el
  sitio está cerrado al público.
- **No se compara con mediciones anteriores:** eran de otras versiones y, varias, con otro método.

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

**Cruce de direcciones hecho en la vista previa; recuento por colección, pendiente.**

**Antes: el sitio actual del cliente.** Su rastreo completo (`docs/url-map.csv`): 650 direcciones,
todas con respuesta 200.

| Sección     | Direcciones |
| ----------- | ----------- |
| Repuestos   | 435         |
| Maquinaria  | 122         |
| Blog        | 53          |
| Corporativo | 34          |
| Otras       | 6           |
| **Total**   | **650**     |

Por tipo de página: 433 modelos, 108 institucionales, 51 tipos, 32 categorías, 20 marcas y 6 sin
clasificar.

**Después: el sitio nuevo.** Las direcciones del sitemap de la vista previa de `c61c573b`, el
2026-12-02: 759.

| Sección                                                            | Direcciones |
| ------------------------------------------------------------------ | ----------- |
| Repuestos: modelos                                                 | 350         |
| Repuestos: tipos                                                   | 32          |
| Repuestos: marcas                                                  | 13          |
| Repuestos: categorías técnicas                                     | 12          |
| Repuestos: índices                                                 | 2           |
| Maquinaria nueva                                                   | 132         |
| Maquinaria usada                                                   | 145         |
| Maquinaria: índice                                                 | 1           |
| Lubricantes                                                        | 7           |
| Portada, páginas institucionales y artículos del blog (en la raíz) | 62          |
| Blog: índice                                                       | 1           |
| Otras                                                              | 2           |
| **Total**                                                          | **759**     |

**Por qué las dos cifras no se comparan fila a fila:**

- El sitio nuevo tiene páginas que el actual no tenía: una por cada unidad usada, y las páginas
  generales de tipo de maquinaria nueva.
- El sitemap deja fuera a propósito lo que no debe indexarse (categorías y marcas sin unidades,
  listados filtrados, la búsqueda).
- Varias direcciones del sitio actual pasan a ser redirecciones, no páginas.
- La base de la vista previa no es idéntica a la del sitio publicado.

**El cruce dirección a dirección** (2026-12-02, vista previa de `60cd164e`, el mismo código que
`a09105f1` de `main`; `scripts/qa/cruce-migracion.ts`, solo lectura). Se pidió al sitio nuevo cada
una de las 650 direcciones del sitio actual, sin seguir redirecciones:

| Sección     | Direcciones | Página (200) | Redirección en el código | Redirección en la base, con destino 200 | Sin página ni redirección |
| ----------- | ----------- | ------------ | ------------------------ | --------------------------------------- | ------------------------- |
| Repuestos   | 435         | 358          | 0                        | 77                                      | 0                         |
| Maquinaria  | 122         | 95           | 1                        | 24                                      | 2                         |
| Blog        | 53          | 53           | 0                        | 0                                       | 0                         |
| Corporativo | 34          | 10           | 0                        | 22                                      | 2                         |
| Otras       | 6           | 6            | 0                        | 0                                       | 0                         |
| **Total**   | **650**     | **522**      | **1**                    | **123**                                 | **4**                     |

- **646 de 650** tienen su página o su redirección en la vista previa.
- **Las 4 restantes**, pedidas después al sitio publicado: 3 responden 301 allí (`/elementor-48399/`,
  `/excavadoras/` y la categoría «compactadores» de usada; sus redirecciones se crearon en el panel
  del sitio publicado y no están en la base de la vista previa) y 1 responde 404:
  `/maquinaria-pesada/test/`, una página de prueba del sitio actual que no se migra.
- **Límite del método.** En una vista previa las redirecciones guardadas en la base no se aplican
  (la protección del despliegue impide cargarlas). De las 123 se comprobó que la redirección existe
  en la base y que su destino responde 200; que se aplican solo se ve en el dominio publicado (tabla
  siguiente). Ningún destino dio error.

**El mismo cruce en el dominio publicado** (2026-12-02, despliegue de `575276a4`;
`scripts/qa/cruce-publicado.ts`: 726 peticiones GET anónimas a páginas públicas, de una en una).
Aquí las redirecciones sí se aplican, y se siguió cada una hasta su destino:

| Sección     | Direcciones | Página (200) | Redirección con destino 200 | Sin página ni redirección |
| ----------- | ----------- | ------------ | --------------------------- | ------------------------- |
| Repuestos   | 435         | 357          | 78                          | 0                         |
| Maquinaria  | 122         | 73           | 47                          | 2                         |
| Blog        | 53          | 53           | 0                           | 0                         |
| Corporativo | 34          | 10           | 24                          | 0                         |
| Otras       | 6           | 6            | 0                           | 0                         |
| **Total**   | **650**     | **499**      | **149**                     | **2**                     |

- **648 de 650** responden con su página o con una redirección que acaba en una página. Ninguna
  redirección lleva a un error ni sale del dominio.
- **Las 2 que dan 404:**
  - `/maquinaria-pesada/test/`, la página de prueba del sitio actual, que no se migra.
  - `/maquinaria-pesada/maquinaria-pesada-nueva/marcas/dynapac/compactadores/`. En la vista previa
    responde 200; en el sitio publicado, 404 (la marca y su página de pavimentadoras responden 200).
    Era un defecto de los datos del sitio publicado (capítulo 4). **Corregido el 2026-12-04**
    (anexo E): la dirección responde 200. Con ello son 649 de 650; la tabla de arriba es la del
    2026-12-02.
- Las cifras difieren de las de la vista previa porque las dos bases no son idénticas: en el sitio
  publicado hay más direcciones de maquinaria que son redirección y no página.
- Se repite con la versión congelada.

**Recuento por colección** en la base de la vista previa (2026-12-02,
`scripts/qa/recuento-migracion.ts`, solo lectura), frente a los inventarios de cada importación:

| Contenido                | En la base | Inventario                                                            | ¿Cuadra?      |
| ------------------------ | ---------- | --------------------------------------------------------------------- | ------------- |
| Artículos del blog       | 53         | 53 artículos importados (`docs/blog-importacion.md`)                  | Sí            |
| Modelos de repuestos     | 349        | 351 del rastreo, menos los 2 duplicados «-copy» que no se migran      | Sí            |
| Marcas de repuestos      | 13         | 13 (`docs/repuestos-importacion.md`)                                  | Sí            |
| Unidades usadas          | 134        | 128 de maquinaria, 4 aditamentos y 2 bulldozers del catálogo tal cual | Sí            |
| Equipos nuevos (fichas)  | 103        | 80 fichas, 12 aditamentos y las tarjetas sueltas migradas después     | Sin conciliar |
| Tipos de repuestos       | 33         | 32 de la importación, más el tipo anidado de CASE                     | Sí            |
| Redirecciones en la base | 290        | Sin inventario único: se crearon por tandas                           | Sin conciliar |

«Sin conciliar» quiere decir que la cifra es coherente con lo importado pero no se ha comprobado
registro a registro contra una lista.

**No probado todavía:** la comparación del contenido de cada página con su original (textos,
fotos y fichas), y este mismo recuento en la base del sitio publicado.
