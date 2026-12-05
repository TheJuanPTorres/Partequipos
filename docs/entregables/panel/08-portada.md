# Portada: diapositivas, testimonios y preguntas frecuentes

<!-- Registro interno: verificado contra src/collections/PaginaInstitucional.ts (campo «Hero de la portada», secciones de la portada), Testimonio.ts, PreguntaFrecuente.ts, src/lib/fields/reglasPortada.ts y src/components/admin/aviso/AvisoRecorteMovil.tsx. Probado en el preview: PENDIENTE. -->

La portada es la primera página que ve un cliente. Aquí aprendes a cambiar sus **diapositivas** (el carrusel grande de arriba), a gestionar los **testimonios** y las **preguntas frecuentes**.

## Para qué sirve

- Cambiar el mensaje principal de la web sin pedir ayuda.
- Mostrar lo que dicen los clientes.
- Responder de antemano a las dudas que más se repiten.

## Antes de empezar

- Ten a mano las **fotos**: una horizontal para escritorio y, si puedes, un recorte vertical para móvil.
- Tamaño recomendado de la foto de fondo: **2.560 × 1.440 px**, horizontal. Una foto de menos de 1.200 px de ancho se ve borrosa en pantallas grandes y el panel te avisa.
- Entra a **Portada › Portada**. La portada es una página más, que tiene su propia entrada dentro del grupo **Portada**.

## Guía 1: cambiar una diapositiva del carrusel

1. Entra a **Portada › Portada**. También sirve **Cambiar una diapositiva de la portada** en **Lo más habitual** del panel.
2. Busca el bloque **Hero de la portada** y dentro **Diapositivas**. Cada diapositiva es una fila; abre la que quieras cambiar.
3. Cambia el **Título**. Se pinta en mayúsculas por diseño. Un salto de línea parte el título en varias líneas. Es obligatorio aunque lo ocultes, porque lo leen las personas que usan lector de pantalla.
4. Cambia el **Párrafo**: es el texto del recuadro de vidrio. No se muestra en móvil.
5. Cambia la **Imagen de fondo** (obligatoria). Para el móvil, sube también la **Imagen de fondo para móvil (vertical)**, por ejemplo de 1080 × 1620 px. Sin ella, en los teléfonos se descarga la foto de escritorio en grande y la portada tarda mucho más.
6. Si quieres una máquina recortada delante del título, sube la **Máquina recortada (PNG transparente)** y elige su **Posición de la máquina**: **Debajo del título** o **Sobre el título (lo cruza, en escritorio)**.
7. Para el «+» del recuadro, escribe el **Enlace del «+»** (una ruta de la web que empiece por «/» o una dirección https://) y su **Nombre accesible del enlace**, que dice a dónde lleva.
8. Elige qué se ve con las casillas **Mostrar título**, **Mostrar texto circular** y **Mostrar recuadro de descripción**. Desmarcadas todas, la diapositiva queda solo con la foto.
9. Pulsa **Guardar**.

Para **ordenar** las diapositivas, arrastra cada fila. Con una sola diapositiva no se muestran las flechas del carrusel.

![Ficha de la portada con «Hero de la portada» y una diapositiva abierta](capturas/panel-portada-1.jpg)

### Cómo comprobarlo en la web

Abre la portada en otra pestaña con **Ver en el sitio** y recarga con Ctrl + F5. Comprueba la diapositiva en escritorio y en el móvil: título legible sobre la foto, sin cortes.

<!-- ayuda: testimonios -->

## Guía 2: añadir un testimonio

1. Entra a **Portada › Testimonios** y pulsa **Crear**.
2. Escribe **Nombre de la persona**, y si quieres **Empresa** y **Ciudad o departamento**.
3. Escribe el **Testimonio**: la frase de la persona.
4. Si tienes foto, súbela en **Foto**. Si hay vídeo, usa **Vídeo del testimonio** (un MP4 propio) o **Vídeo de YouTube del testimonio** (un enlace; con «&t=21s» empieza en ese segundo).
5. En **Autorización de uso** marca «Tengo la autorización firmada de esta persona para publicar su nombre, foto y testimonio», apunta la **Fecha de la autorización** y **Dónde está el documento**. Sirve para encontrarlo si la persona pide retirar su testimonio.
6. Marca **Publicado** para que salga en la web. Pulsa **Guardar**.

**Un testimonio no se publica sin la autorización de la persona.** Si intentas publicarlo sin marcarla, el panel dice «No se puede publicar sin la autorización de uso marcada: el testimonio es de una persona real.» Hay una excepción: un vídeo que el cliente ya publicó en su canal de YouTube. Para ese caso existe la casilla **Vídeo ya publicado por el cliente en su canal de YouTube**, que pide el enlace del vídeo y vuelve opcionales la frase y la autorización.

El **Orden** se cambia arrastrando las filas de la lista.

![Ficha de un testimonio](capturas/panel-portada-3.jpg)

<!-- ayuda: preguntas-frecuentes -->

## Guía 3: añadir una pregunta frecuente

1. Entra a **Portada › Preguntas frecuentes** y pulsa **Crear**.
2. Escribe la **Pregunta** y la **Respuesta**. La respuesta es texto sin formato; para enlazar a otra página escribe `[texto del enlace](/ruta/)` o `[texto](https://…)`.
3. Deja marcada **Publicada** para que salga en la web.
4. Pulsa **Guardar**. Arrastra las filas de la lista para cambiar el orden.

## Resultado esperado y cómo comprobarlo en la web

Abre la portada con **Ver en el sitio** y baja hasta las secciones de testimonios y de preguntas. Un testimonio sin publicar o una pregunta sin **Publicada** no salen.

## Errores frecuentes

| Qué ves                                                    | Por qué pasa                                                           | Qué hacer                                                     |
| ---------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| «La primera diapositiva no tiene imagen para móvil.»       | Subiste solo la foto de escritorio                                     | Sube la **Imagen de fondo para móvil (vertical)**             |
| El título se corta o no se lee                             | La foto de fondo es muy clara u oscura                                 | Prueba con otra foto, o con otro recorte de la misma          |
| «No se puede publicar sin la autorización de uso marcada…» | Falta la autorización                                                  | Marca la autorización o la casilla del vídeo del cliente      |
| La pregunta no sale en la web                              | **Publicada** está desmarcada                                          | Márcala                                                       |
| El «+» no aparece                                          | Falta el **Enlace del «+»**, o la casilla del recuadro está desmarcada | Escribe el enlace y marca **Mostrar recuadro de descripción** |
| «Usa una ruta del sitio que empiece por «/»…»              | El enlace no es válido                                                 | Escríbelo así: `/contactanos/` o `https://…`                  |

## Para saber más

- La portada tiene más secciones editables en la misma página, como **Maquinaria pesada nueva**, **Maquinaria pesada usada**, **Venta de repuestos**, **Nuestra Compañía**, **Catálogo** y **Sedes**. Cada una se llama en el panel «Sección «…» de la portada».
- Las **Sedes** que salen en la portada se editan en **Empresa y sedes**.
