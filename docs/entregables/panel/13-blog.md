# Blog: artículos y categorías

<!-- Registro interno: verificado contra src/collections/Articulo.ts y CategoriaBlog.ts (etiquetas de campo y ayudas), src/lib/panel/menu.ts («Artículos», «Categorías del blog»). Probado en el preview: PENDIENTE. -->

El blog de Partequipos son las noticias de la web (`/noticias/`). Cada **artículo** tiene su propia página y pertenece a una **categoría** del blog.

## Para qué sirve

Con esta guía publicas un artículo nuevo, lo fijas arriba cuando es importante y lo enlazas con la maquinaria o los repuestos de los que habla.

## Antes de empezar

- Ten el texto listo y una **imagen destacada** (JPEG, PNG o WebP). Súbela antes en **Fotos y archivos › Imágenes**, con su texto alternativo, o súbela desde el propio artículo.
- Mira «Borrador, publicar y programar» si quieres dejarlo a medias o programarlo.

<!-- ayuda: articulos -->

## Pasos: publicar un artículo

1. Entra a **Blog › Artículos** y pulsa **Crear**.
2. Escribe el **Título**. La **Dirección web** se crea sola a partir del título y, una vez publicada, ya no se puede cambiar (mira «Direcciones web»).
3. Elige la **Categoría**: dice en qué listado del blog aparece el artículo.
4. Pon la **Fecha de publicación**. Ordena el blog (lo más reciente va primero) y es la fecha que ven los buscadores.
5. Escribe la **Entradilla**: el resumen que sale en el índice y al compartir el artículo.
6. Sube la **Imagen destacada**: se ve en el índice y al compartir en redes.
7. Escribe el **Contenido** en el editor de texto.
8. Si quieres, completa **Autor**: es la firma. Vacío, firma «Partequipos». Con el nombre de una persona, los buscadores la leen como autora.
9. Pulsa **Guardar** (o publica, según lo que explica «Borrador, publicar y programar»).

![Formulario de un artículo, parte alta con Título, Dirección web, Categoría, Fecha de publicación, Fijar arriba y Autor](capturas/panel-blog-1.jpg)

## Pasos: fijar un artículo arriba

1. Abre el artículo y marca **Fijar arriba**.
2. Guarda.

El artículo sale primero en el blog y en su categoría, aunque haya otros más recientes. Si fijas varios, salen primero todos ellos, del más reciente al más antiguo.

## Pasos: enlazar con repuestos o maquinaria

El final del artículo puede enlazar a una categoría de la tienda. En **Categoría relacionada** elige una categoría de repuestos, de maquinaria usada o de maquinaria nueva. Si la dejas vacía, la web intenta deducirla del título.

## Pasos: cuidar cómo sale en Google y en redes

En el bloque **Buscadores y redes sociales** puedes escribir un **Título para buscadores**, una **Descripción para buscadores** y una **Imagen al compartir en redes**. Si los dejas vacíos, la web usa el título y la entradilla del artículo. Mira «SEO básico».

<!-- ayuda: categorias-blog -->

## Las categorías del blog

En **Blog › Categorías del blog** cada categoría tiene **Nombre**, **Dirección web** y **Descripción**, y su propio bloque **Buscadores y redes sociales**. La categoría es una página con los artículos que la llevan.

## Resultado esperado y cómo comprobarlo en la web

1. Pulsa **Ver en el sitio** en el artículo guardado.
2. Comprueba título, fecha, imagen y texto.
3. Abre `/noticias/` y mira que sale en el índice, en la posición que le toca por fecha (o la primera, si lo fijaste).

![Índice del blog en la web](capturas/panel-blog-2.jpg)

## Errores frecuentes

| Qué ves                                                 | Por qué pasa                                           | Qué hacer                                                    |
| ------------------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------ |
| El artículo no sale en el índice                        | Está en borrador                                       | Publícalo (mira «Borrador, publicar y programar»)            |
| El artículo sale en otro sitio del índice               | El blog se ordena por fecha                            | Cambia la fecha, o marca **Fijar arriba**                    |
| No puedes cambiar la **Dirección web**                  | Ya está publicada                                      | Mira «Direcciones web»: hay que pedir el cambio              |
| «La dirección web … ya la usa una página institucional» | Un artículo y una página no pueden compartir dirección | Elige otra dirección web antes de guardar                    |
| Aviso de texto alternativo flojo                        | La imagen se subió sin descripción útil                | Descríbela en su ficha (mira «Imágenes: formatos y tamaños») |
