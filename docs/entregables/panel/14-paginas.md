# Páginas: bloques y código

<!-- Registro interno: verificado contra src/collections/PaginaInstitucional.ts y src/collections/bloques/bloquesPagina.ts (etiquetas, ayudas y tipos de bloque), src/collections/Users.ts (permiso «Puede usar código»). El modo «Editor visual» existe en el código pero se filtra de las opciones: no se menciona. Probado en el preview: PENDIENTE. -->

Una **página** es un contenido de la web que no es un producto ni un artículo: una página institucional, una legal, una campaña o un aviso. Se arma con **bloques**: piezas ya diseñadas (cabecera con vídeo, cifras, galería…) que colocas una tras otra.

## Para qué sirve

Con esta guía creas o cambias una página sin escribir código, y sabes qué bloque usar para cada cosa.

## Antes de empezar

- Las fotos y vídeos que vayas a usar deben estar ya en **Fotos y archivos**.
- Decide la **dirección web** antes de guardar por primera vez: después no se cambia sola (mira «Direcciones web»).

<!-- ayuda: paginas -->

## Pasos: crear una página con bloques

1. Entra a **Páginas** y pulsa **Crear**.
2. Escribe el **Título**. En **Cómo se construye esta página** deja «Bloques (el editor de siempre)».
3. Si quieres, escribe una **Entradilla**: el párrafo que sale bajo el título.
4. En **Bloques de la página**, añade un bloque y elige su tipo. Rellena sus campos. Repite con cada bloque.
5. Arrastra los bloques para ordenarlos: salen en la web en ese orden.
6. Guarda o publica.

![Página con «Bloques de la página» abierto](capturas/panel-paginas-1.jpg)

> Si añades bloques, la página se compone con ellos y dejan de mostrarse **Contenido** y **Secciones con ancla**.

## Los bloques que puedes usar

| Bloque                             | Para qué sirve                                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Cabecera con vídeo**             | La parte de arriba de la página: **Título** (es el título principal), **Antetítulo** opcional, **Vídeo de fondo** o **Imagen de fondo** |
| **Presentación con imagen**        | Texto al lado de una imagen, con **Texto del botón** y **Enlace del botón** opcionales                                                  |
| **Cifras**                         | Números que cuentan al llegar con el scroll: **Prefijo**, **Número**, **Sufijo** y **Etiqueta**                                         |
| **Franja con texto en movimiento** | Una frase que se repite de lado a lado sobre una foto                                                                                   |
| **Marcas aliadas**                 | Una tarjeta por empresa, con logo, foto, color y enlace a su web                                                                        |
| **Tarjetas expandibles**           | Tarjetas de las que una está abierta y las demás plegadas                                                                               |
| **Galería**                        | Una rejilla de imágenes                                                                                                                 |
| **Vídeo de YouTube**               | Un vídeo que solo se carga cuando alguien pulsa «reproducir»                                                                            |
| **Formulario de contacto**         | Un formulario cuyas solicitudes llegan a **Solicitudes y contacto**                                                                     |
| **Proceso paso a paso**            | Pasos numerados solos (01, 02, 03…)                                                                                                     |
| **Documento en visor**             | Un PDF que se hojea como libro                                                                                                          |
| **HTML**                           | Código propio: solo con el permiso «Puede usar código»                                                                                  |

Cada bloque tiene un campo **Ancla** opcional: un nombre corto, sin «#», para enlazar a ese bloque (por ejemplo «taller»). Escríbelo exacto: distingue mayúsculas.

## Pasos: la página en modo «Código»

Es para páginas que no encajan en los bloques, como las de una campaña. **Solo lo usa un administrador o quien tenga el permiso «Puede usar código»** (mira «Roles y permisos»).

1. En **Cómo se construye esta página**, elige «Código (HTML y CSS)».
2. En **Código de la página**, escribe el **HTML** (sin `<html>`, `<head>` ni `<body>`) y el **CSS**.
3. Guarda. El panel limpia el código y te dice qué quitó en **Lo que se quitó al guardar**; lo que se pinta es lo de arriba, ya limpio.

El CSS solo afecta a esa página: no toca la cabecera, el pie ni otras páginas. En el HTML no se puede usar `h1`: el título de la plantilla es el principal. Si desmarcas **Mostrar el título (h1) de la plantilla**, el título sigue ahí para Google y los lectores de pantalla, pero no se ve.

## Resultado esperado y cómo comprobarlo en la web

1. Pulsa **Ver en el sitio** (o la vista previa antes de publicar).
2. Comprueba que los bloques salen en el orden elegido, en escritorio y en el móvil.
3. Si usaste anclas, abre la página con `#ancla` al final y mira que baja al bloque.

## Errores frecuentes

| Qué ves                                | Por qué pasa                                                   | Qué hacer                           |
| -------------------------------------- | -------------------------------------------------------------- | ----------------------------------- |
| No ves «Código» como opción            | No tienes el permiso «Puede usar código»                       | Pídelo a un administrador           |
| Escribiste en **Contenido** y no se ve | Hay bloques añadidos: con bloques, **Contenido** no se muestra | Usa un bloque, o quita los bloques  |
| Parte de tu HTML o CSS desapareció     | La web quita lo que no es seguro                               | Mira **Lo que se quitó al guardar** |
| El enlace a un ancla no baja al bloque | El ancla no coincide exacto (mayúsculas)                       | Cópiala tal cual del bloque         |

## Para saber más

- **Portada:** su contenido se edita en su propia guía («Portada»).
- **Servicio técnico:** es una página con su propio diseño; mira «Servicio técnico».
