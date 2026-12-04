# Referencia de campos

Para cada lista del panel: cada campo con su etiqueta, la ayuda que aparece bajo él y si es obligatorio. Es una consulta: no hace falta leerla de seguida.

<!-- Generado por scripts/entregables/campos.mjs desde src/collections y src/globals. No editar a mano. -->

## Mensajes recibidos

### Solicitudes y contacto

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Tipo | — | Sí |
| Estado | Nueva → Contactada (ya hablaste con la persona) → Cerrada. No la borres: conserva el historial. Solo las «Nuevas» cuentan como pendientes. | Sí |
| Responsable | Quién se encarga de esta solicitud. | No |
| Fecha de contacto | Se apunta sola al pasar de «Nueva»; puedes corregirla. | No |
| Notas internas | Solo las ve el equipo en el panel; nunca salen al visitante. | No |
| Nombre | — | Sí |
| Correo | — | Sí |
| Teléfono | — | No |
| Empresa | — | No |
| Ciudad | — | No |
| Interesado en | — | No |
| Perfil | — | No |
| Mensaje | — | Sí |
| Equipo o modelo consultado | Se rellena solo cuando la solicitud sale de una ficha. | No |
| Producto consultado (texto) | — | No |
| URL de origen | Página desde la que se envió el formulario. | No |
| Autorizó el tratamiento de datos | Si la persona marcó la casilla de autorización (Ley 1581 de 2012) al enviar el formulario. Las solicitudes anteriores al 27 de noviembre de 2026 no lo registran. | No |
| Texto que aceptó | El texto de la casilla que aceptó. La fecha es la de la solicitud. | No |

## Portada

### Preguntas frecuentes

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Pregunta | — | Sí |
| Respuesta | Texto sin formato. Para enlazar a otra página escribe [texto del enlace](/ruta/) o [texto](https://…). | Sí |
| Orden | — | No |
| Publicada | — | No |

### Testimonios

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre de la persona | — | Sí |
| Empresa | — | No |
| Ciudad o departamento | — | No |
| Testimonio | La frase de la persona. Es opcional solo en un vídeo que el cliente ya publicó en su canal (casilla de abajo). | No |
| Vídeo del testimonio | Opcional. Un MP4 propio; para YouTube, el campo de abajo. | No |
| Vídeo de YouTube del testimonio | Opcional. Enlace de YouTube; si lleva «&t=21s», empieza en ese segundo. | No |
| Vídeo ya publicado por el cliente en su canal de YouTube | Márcala solo si el vídeo del enlace de YouTube ya está publicado en el canal de Partequipos. Entonces la frase y la autorización de uso son opcionales. Si más adelante llegan, añádelas aquí. | No |
| Tengo la autorización firmada de esta persona para publicar su nombre, foto y testimonio | — | No |
| Fecha de la autorización | — | No |
| Dónde está el documento | Para poder encontrarlo si la persona pide retirar su testimonio. | No |
| Foto | Tamaño recomendado: 1.200 × 900 px. | No |
| Publicado | Solo se puede marcar con la autorización de uso marcada, o con la casilla del vídeo ya publicado por el cliente. | No |
| Orden | — | No |

## Maquinaria

### Atributos de ficha

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Cómo se llama en la ficha: «Potencia neta», «Peso operativo»… | Sí |
| Icono | — | Sí |
| Unidad | Se escribe después del valor. Por ejemplo: hp, kW, t, kg, mm, m, cm, L, km/h, rpm. Vacía, sin unidad. | No |
| Tipo de valor | «Número»: en la máquina solo se puede escribir un número. | Sí |

### Categorías (nuevas)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Descripción | — | No |
| Tipos que agrupa | Tipos de distintas marcas que se listan en esta categoría. Es lo que define su contenido. | No |
| Imagen de la tarjeta | Opcional. Foto de la categoría para su tarjeta en el índice de tipos de maquinaria nueva. Si la dejas vacía, se usa la primera foto del primer equipo de la categoría. Tamaño recomendado: 1.200 × 900 px. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

### Categorías (usadas)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Descripción | — | No |
| Agrupar en «Otros» | Marcada, la categoría sale dentro de «Otros» (menú e índice de usados). Desmarcada, sale sola en el primer nivel, como Excavadora y Aditamentos. Su página no cambia. | No |
| Imagen de la tarjeta | Opcional. La foto de la tarjeta de esta categoría en la página «Maquinaria pesada usada». Vacía, sale la primera foto de su unidad más reciente. Tamaño recomendado: 1.200 × 900 px. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Mostrar en la web | Desmarcada, la categoría y sus unidades desaparecen de toda la web (menú, índice, «Otros», pestañas, listados y sitemap) sin borrarse del panel, y su dirección da «página no encontrada». Para llevarla a otra página, crear una redirección en «Redirecciones». | No |

### Máquinas nuevas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Como sale en el título de la ficha: tipo, marca y referencia. Ej. «Excavadora Hitachi LANDCROS ZX130-5B» o, en aditamentos, «Martillo para Excavadoras». | Sí |
| Marca | Tiene que ser la marca del tipo de equipo de abajo. Si la cambias, vuelve a elegir el tipo. | Sí |
| Tipo de equipo | Solo aparecen los tipos de la marca elegida arriba. | Sí |
| Código / referencia | Referencia del fabricante, ej. 1150M o ZX350LC-6. | No |
| Entradilla | Resumen de una o dos líneas, bajo el título. | No |
| Descripción comercial | — | No |
| Atributos destacados | Los datos que salen junto al título de la ficha, hasta 5. Elige el atributo (escribe para buscarlo en el catálogo «Atributos de ficha») y escribe solo el valor; arrastra para ordenarlos. Si no pones ninguno, la ficha enseña los de siempre, sacados de la «Ficha técnica». | No |
| Atributos destacados › Atributo | — | Sí |
| Atributos destacados › Valor | Solo el valor: la unidad la pone el catálogo. | Sí |
| Ficha técnica | Pares etiqueta/valor tal como los publica el fabricante. No inventar datos: si no hay dato oficial, se deja fuera. En la ficha salen como mucho 5, junto al título: potencia neta, peso operativo, motor, fuerza de tracción máxima y ancho de la zapata (se reconocen por la etiqueta); si falta alguna, se completa con las siguientes filas, en el orden de aquí. «Destacar» elige los datos de la tarjeta del equipo en la página de su marca. | No |
| Ficha técnica › Etiqueta | Ej. «Peso operativo», «Potencia neta». | Sí |
| Ficha técnica › Valor | Incluir la unidad: «20.500 kg», «122 kW». | Sí |
| Ficha técnica › Destacar | Junto al título de la ficha, con icono. Máximo 4. | No |
| Ficha técnica › Icono | Sin elegir, se usa «Otro dato». | No |
| Ficha técnica completa (PDF) | Opcional. Sale como «Descargar ficha técnica completa». Sin documento, el botón no aparece. Súbelo aquí con «Crear» (PDF, máximo 30 MB) o elige uno ya subido en «Documentos». | No |
| Vista 360 (enlace) | Opcional. El enlace de la vista 360 del equipo (empieza por https://). Sale el botón «Ver en vista 360», que la abre en una ventana sobre la ficha. Vacío, no hay botón. | No |
| Fotos | Puedes subir varias a la vez. Ordénalas arrastrando: la primera es la portada (y la imagen al compartir en redes). Tamaño recomendado: 1.600 px de ancho o más; la primera es la de la tarjeta. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Mostrar en la web | Desmarcada, el equipo desaparece de toda la web (listados, «Otras referencias», menú, buscador, portada y sitemap) sin borrarse del panel, y su ficha lleva a la página de su tipo. Vuelve al marcarla. | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Orden | Posición del equipo dentro de su tipo (1, 2, 3…), en la página de la marca y en las del tipo. Vacío: después de los que tienen orden, por nombre. | No |

### Máquinas usadas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Como sale en el título de la ficha y en la tarjeta: tipo, marca, modelo y año. Ej. «Excavadora Hitachi ZX200-3 2016». | Sí |
| Categoría | Determina en qué listado de categoría aparece la unidad. | Sí |
| Marca | Si la marca no está en la lista, créala aquí mismo: tendrá su propia página en el sitio. | No |
| Modelo | Como lo escribe el fabricante, con guiones y mayúsculas. Ej. «ZX200-3». Debajo salen los que ya usan otras unidades de esta marca. | No |
| Año | Año de fabricación de la máquina, no de la publicación. Cuatro cifras. | No |
| Horómetro (horas) | Horas de trabajo acumuladas, sin puntos. Es el dato que más comparan los compradores. | No |
| Ubicación | Ciudad donde está la máquina; condiciona el costo de traslado. | No |
| Peso operativo (t) | — | No |
| Serial | Solo aditamentos. Opcional. Sale en la ficha, con sus datos, y en la tarjeta del listado. | No |
| Descripción corta | Solo aditamentos. Opcional, hasta 140 caracteres. Sale en la tarjeta del listado (como mucho 3 líneas). Vacía, la tarjeta queda como siempre. | No |
| Descripción | — | No |
| Ficha técnica (PDF) | Opcional. Sale como «Ficha técnica» en la tarjeta de la portada. Sin documento, el botón no aparece. Súbelo aquí con «Crear» (PDF, máximo 30 MB) o elige uno ya subido en «Documentos». | No |
| Fotos | Puedes elegir o subir varias a la vez. Arrastra para ordenarlas: la PRIMERA es la portada (la de la tarjeta del listado y la de arriba de la ficha). Tamaño recomendado: 1.600 px de ancho o más; la primera es la de la tarjeta. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | No |
| Mostrar en la web | Desmarcada, la unidad desaparece de toda la web (listados, portada, menú, buscador y sitemap) sin borrarse del panel, y su página lleva a su categoría de forma temporal. Para una unidad VENDIDA usa «Disponible». | No |
| Disponible | Al venderse, desmarcar en vez de borrar: conserva el historial y permite deshacer. | No |
| Fecha de publicación | Ordena los listados: primero la más reciente. Por defecto, hoy; se puede cambiar. | No |

### Marcas (nuevas)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Color de la tarjeta | El fondo de la tarjeta, arriba a la izquierda. Vacío: blanco. Sobre un color claro, la franja de luz y los textos van oscuros. | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Color de la tarjeta: final del degradado | Abajo a la derecha. Vacío: el mismo color, un poco más claro (u oscuro si es claro). | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Sin logo propio: el del sitio | Solo si «Logo de la tarjeta» está vacío: el logo de la marca de todo el sitio, tal cual o en blanco (para colores oscuros). | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Logo de la tarjeta (PNG o WebP transparente) | Se pinta tal cual, con su color, en la caja del logo (todos al mismo tamaño visual). Vacío: el logo del sitio, como diga el campo de arriba. | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Máquina recortada de la tarjeta (PNG o WebP transparente) | La máquina recortada, de perfil y sin fondo (900 px de ancho o más). Decorativa. Vacía, la tarjeta lleva la foto de la marca. | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Distribuidor: nombre | Solo si la marca la vende un distribuidor (por ejemplo, Maquitecno). Sale «Distribuido por» con su logo. | No |
| PORTADA: tarjeta de «Maquinaria pesada nueva» › Distribuidor: logo (PNG o WebP transparente) | Sobre un color oscuro se pinta en blanco. Su texto alternativo es el nombre del distribuidor. | No |
| Descripción | — | No |
| Color de la marca | Color de la franja de las páginas de esta marca (y de sus tipos). Vacío: sin color, igual que el fondo (si no es una marca, p. ej. Aditamentos, déjalo vacío). El texto de la franja se pone solo en blanco o negro, el que mejor se lea. | No |
| Pintar el logo en oscuro (menú y cabecera) | Márcala si el logo es blanco o muy claro: en el menú de la cabecera y en la placa clara de la página de la marca se pintará en una sola tinta oscura para que se vea. Desmarcada, el logo sale con sus colores. | No |
| Textos de la plantilla «Aditamentos» › Antetítulo | — | No |
| Textos de la plantilla «Aditamentos» › Título de la página | El título principal (h1) de la página. | No |
| Textos de la plantilla «Aditamentos» › Franja: texto 1 (ya no se usa) | — | No |
| Textos de la plantilla «Aditamentos» › Franja: texto 2 (ya no se usa) | — | No |
| Textos de la plantilla «Aditamentos» › Franja: texto 3 (ya no se usa) | — | No |
| Textos de la plantilla «Aditamentos» › «Nuestro compromiso»: título | — | No |
| Textos de la plantilla «Aditamentos» › «Nuestro compromiso»: frase en negrita | — | No |
| Textos de la plantilla «Aditamentos» › «Nuestro compromiso»: texto | — | No |
| Textos de la plantilla «Aditamentos» › «Nuestro compromiso»: texto del botón | El botón abre el formulario de contacto. | No |
| Textos de la plantilla «Aditamentos» › «Nuestro compromiso»: foto | La foto a la derecha del texto (en el móvil, debajo). Cuadrada o apaisada, de 1000 px o más. Vacía, el texto ocupa toda la tarjeta. | No |
| Textos de la página de la marca › Frase sobre la franja de tipos | «{marca}» se sustituye por el nombre de la marca. | No |
| Textos de la página de la marca › Frase de cierre bajo la franja | Una línea nueva es un salto de línea. | No |
| Diseño «Kit de marca» › Foto de fondo de la cabecera | La foto propia de la marca, horizontal y grande (1920 px o más de ancho). Se oscurece un poco para que el texto se lea. Vacía, la cabecera queda oscura lisa. | No |
| Diseño «Kit de marca» › Emblema de fondo | El emblema o mascota de la marca: un grabado en tinta oscura sobre fondo claro o transparente (WebP o PNG). Se pinta enorme y casi transparente detrás de las secciones y gira despacio al bajar. | No |
| Diseño «Kit de marca» › Mostrar el emblema de fondo | Desmarcada, el emblema no se pinta aunque esté subido (por ejemplo, mientras el cliente no confirme el permiso de uso de la mascota). | No |
| Tipos de máquina de la marca | En el orden en que salen en la web: la página de la marca, su menú y las categorías de maquinaria nueva. Arrastra las filas para cambiarlo; uno nuevo entra al final. | No |
| Logo | Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Foto de la marca (fondo de su página) | Una foto de obra de la marca, NO la máquina recortada (esa va arriba, en el grupo «PORTADA: tarjeta…», campo «Máquina recortada de la tarjeta»). Es el fondo de la cabecera de la página de la marca y la foto de su tarjeta de la portada mientras no tenga máquina. Si el «Kit de marca» tiene «Foto de fondo de la cabecera», manda esa. Tamaño recomendado: 1.200 × 900 px. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Diseño de la página | «Plantilla 1»: una tarjeta por tipo, como las demás marcas. «Aditamentos»: la plantilla de Andrés de la marca de aditamentos, con un bloque por tipo y sus productos, el contacto, la franja de servicios, «Nuestro compromiso» y las sedes. «Kit de marca»: el diseño nuevo del cliente (2026-10-25) con la cabecera partida en el color de la marca, la píldora de navegación, la cinta de tipos y una sección por tipo; usa el «Color de la marca», la foto de fondo y el emblema de abajo. | No |
| Mostrar en la web | Desmarcada, la marca, sus tipos y sus equipos desaparecen de toda la web (menú, listados, filtros, portada, buscador y sitemap) sin borrarse del panel, y sus páginas llevan con un 301 a la página de abajo. | No |
| Si está oculta, sus páginas llevan a | Categoría de maquinaria nueva a la que redirigen (301) la página de la marca, las de sus tipos y sus fichas. Vacío: el índice de maquinaria nueva. | No |
| Enlace externo (marca sin página propia) | Solo para una marca que NO tiene página en este sitio (por ejemplo, la de un distribuidor oficial). Relleno, sus enlaces del menú y del índice de marcas llevan a esta dirección en otra pestaña (en la banda de logos de la portada el logo no es enlace, como los demás), su página de aquí deja de existir, no sale en el sitemap, sus equipos nuevos no se publican en la web, y su tarjeta de «Maquinaria pesada nueva» en la portada lleva a esta dirección. Vacío, la marca tiene su página como siempre. | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Posición en la portada | 1, 2, 3… es el orden de las tarjetas de «Maquinaria pesada nueva» de la portada. Todas las marcas visibles salen; las que no tienen número, al final por nombre. | No |

### Marcas (usadas)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Descripción | Texto bajo el título de la página de la marca. También sirve de descripción en Google si no escribes una abajo. | No |
| Misma marca en maquinaria nueva | Opcional. Si la vendemos nueva, su página enlaza a la de nueva. | No |
| Misma marca en repuestos | Opcional. Si tenemos repuestos, su página enlaza a la de repuestos. | No |
| Logo | Opcional. Sale en la tarjeta de la marca en la página «Maquinaria pesada usada» (entero, sobre gris claro: mejor un logo de color). Vacío, sale la primera foto de su unidad más reciente. Todavía no sale en la página de la marca. Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

### Textos de las fichas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Imagen de «Contáctanos para recibir asesoría» | Opcional. A la derecha del recuadro de contacto, al final de cada ficha. Una persona o máquina recortada (PNG transparente) sobresale por arriba; una foto (JPG o WebP) llena esa mitad del recuadro. Vacío: el recuadro sin imagen. | No |

### Tipos de máquina

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Marca | — | Sí |
| Descripción | — | No |
| Tipos que agrupa | Opcional. Solo para un tipo que reúne otros de la misma marca (ej. «Vibrocompactador» reúne los de suelo, de llantas y de doble rodillo): su página lista los equipos de estos tipos. | No |
| Equipos del tipo | En el orden en que salen en la web: la página del tipo, la de su categoría y «Otras referencias» de la ficha. Arrastra las filas para cambiarlo; uno nuevo entra al final. | No |
| Imagen de la tarjeta | Opcional. Foto del tipo para su tarjeta en la página de la marca. Si la dejas vacía, se usa la primera foto del primer equipo de este tipo. Tamaño recomendado: 1.200 × 900 px. | No |
| Render recortado | Opcional. La máquina recortada, PNG o WebP con fondo transparente, para la cinta de tipos de la página de la marca (diseño «Kit de marca»). Si la dejas vacía, se usa la imagen de la tarjeta o la primera foto de sus equipos. Tamaño recomendado: PNG o WebP transparente, 1.600 px de ancho. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Tarjeta en el índice de tipos de maquinaria nueva | Solo para un tipo que todavía NO tiene su página general (una «Categoría de maquinaria nueva» con su nombre): marcada, el índice de tipos y el menú enseñan este tipo y llevan a su página en la marca. Con categoría, el índice y el menú llevan siempre a la categoría. Solo sale si el tipo (o los que agrupa) tiene equipos. | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Orden | Posición del tipo en la página de su marca, en la barra de tipos y en el menú (1, 2, 3…). Vacío: después de los que tienen orden, por nombre. | No |

## Repuestos

### Categorías técnicas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Color de la marca | Opcional, con el logo: el color del botón de esta página en el menú y de su acceso desde la categoría. El texto se pone solo en blanco o negro, el que mejor se lea. | No |
| Descripción | — | No |
| Enlace en la tienda | Opcional. La dirección (https://…) de la página de esta categoría en la tienda. Si lo dejas vacío, lleva a la tienda general (la del botón «Tienda» de la cabecera). | No |
| Título en portada | Opcional. Vacío: la tarjeta de la portada usa el nombre de la categoría. | No |
| Enlace de la tarjeta | A dónde llevan la tarjeta de la portada y la categoría en las páginas de marca. Ruta del sitio (/…) o https://. | No |
| Título de la sección de tipos | El título que sale sobre los grupos de «Qué incluye». Déjalo vacío para el automático: «Elige el repuesto de (el nombre de la categoría) que necesitas». | No |
| Qué incluye | Los grupos de productos de la categoría (de 2 a 8 suelen bastar): cada uno con su foto, su nombre y la lista de lo que incluye. Salen en la página de la categoría bajo «Elige el repuesto de … que necesitas». | No |
| Qué incluye › Nombre del grupo | — | Sí |
| Qué incluye › Mostrar en la web | Desmarcada, el grupo se guarda pero no sale en la página. Sirve para tener listo un grupo y activarlo cuando se quiera. | No |
| Qué incluye › Foto del grupo | — | No |
| Qué incluye › Descripción del grupo | Opcional. Una o dos frases bajo el nombre, en su tarjeta (p. ej. para qué sirve ese tipo de filtro). Un grupo con descripción sale aunque no tenga productos. | No |
| Qué incluye › Enlace en la tienda | Opcional. La dirección (https://…) de la página de este tipo de repuesto en la tienda. Si lo dejas vacío, lleva a la tienda general (la del botón «Tienda» de la cabecera). | No |
| Qué incluye › Productos que incluye | — | No |
| Qué incluye › Productos que incluye › Producto | — | Sí |
| Qué incluye › Productos que incluye › Enlace en la tienda | Opcional. La dirección (https://…) de la página de este producto en la tienda. Si lo dejas vacío, lleva a la tienda general (la del botón «Tienda» de la cabecera). | No |
| Secciones propias de la página de marca › Presentación: antetítulo | La línea pequeña sobre el título. | No |
| Secciones propias de la página de marca › Presentación: título | — | No |
| Secciones propias de la página de marca › Presentación: texto | El texto de bienvenida. Si lo hay, la cabecera de la página ya no repite la «Descripción» (que sigue sirviendo para buscadores). | No |
| Secciones propias de la página de marca › Presentación: fotos del carrusel | Se ven enteras, una a una, con flechas y puntos; pasan solas cada 5 segundos, con botón de pausa. | No |
| Secciones propias de la página de marca › ¿Por qué elegirnos?: título | Con título y foto, la página lleva su propio «¿Por qué elegirnos?» en lugar del general del sitio. | No |
| Secciones propias de la página de marca › ¿Por qué elegirnos?: texto | — | No |
| Secciones propias de la página de marca › ¿Por qué elegirnos?: foto | — | No |
| Secciones propias de la página de marca › ¿Por qué elegirnos?: frase destacada | En negrita bajo el texto (p. ej. «Nuestro compromiso es…»). | No |
| Secciones propias de la página de marca › ¿Por qué elegirnos?: complemento de la frase | — | No |
| Selector de marcas de lubricantes › Mostrar el selector de marcas en lugar de «Qué incluye» | — | No |
| Selector de marcas de lubricantes › Título del selector | Vacío, «Elige tu marca de lubricantes». | No |
| Selector de marcas de lubricantes › Marcas (en este orden) | Vacío, todas las marcas de lubricantes: primero las que tienen página aquí. Una marca de «Otra web» sin enlace lleva su «Ver productos» a la portada. | No |
| Logo de la marca | Opcional, para una página de MARCA dentro de una categoría (p. ej. Donaldson): va en la cabecera de su página y en su acceso desde la categoría. Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Icono de la marca (menú) | Opcional: el símbolo de la marca SIN su nombre, para el botón del menú (ahí el nombre va escrito al lado). Vacío, el botón lleva solo el nombre. Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Imagen de la tarjeta | La de su tarjeta en la portada, el menú, el índice de categorías técnicas y las páginas de tipo. También la cabecera de su página si no tiene «Fondo del encabezado». Tamaño recomendado: 1.200 × 900 px. | No |
| Vídeo de la tarjeta | Cuadrado (1:1), sin sonido, de 5 a 10 segundos, 720 × 720 y 2 MB como mucho. Sin vídeo, la tarjeta se queda como hoy. | No |
| Fondo del encabezado | Opcional. Foto horizontal de obra a todo el ancho para la cabecera de su página. Vacía, la imagen de la tarjeta (y sin ella, la de la primera marca de repuestos con foto). Tamaño recomendado: 2.560 × 1.440 px (horizontal). | No |
| Foto en la portada | Opcional: si se rellena, manda en la tarjeta de la portada. Vacía: la «Imagen de la tarjeta». Mínimo 500 px de ancho: la tarjeta se pinta hasta 250 px, y el doble en pantallas de alta densidad; más pequeña, se ve pixelada. Tamaño recomendado: 1.200 × 900 px. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| En la portada | Marcada: sale en «Venta de repuestos» de la portada, en el orden de la lista de Categorías técnicas (arrastrando). | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Cuelga de | Solo para una página dentro de otra categoría (p. ej. «Filtros Donaldson» dentro de «Filtración»). Su dirección web es la de esa categoría seguida de la suya, y sale bajo ella en el menú y en su página, no en el índice. Vacío: una categoría normal. | No |

### Marcas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Descripción | Presentación bajo el título de la página de la marca. También sirve de descripción en Google si no hay otra. | No |
| Color de la marca | Color de la franja de las páginas de esta marca (y de sus tipos). Vacío: sin color, igual que el fondo (si no es una marca, p. ej. Aditamentos, déjalo vacío). El texto de la franja se pone solo en blanco o negro, el que mejor se lea. | No |
| Pintar el logo en oscuro (menú y cabecera) | Márcala si el logo es blanco o muy claro: en el menú de la cabecera y en la placa clara de la página de la marca se pintará en una sola tinta oscura para que se vea. Desmarcada, el logo sale con sus colores. | No |
| Color de la baldosa | Fondo de la baldosa de esta marca en el índice de marcas de repuestos. Solo se usa junto con el «Logo para la baldosa»: con los dos, la baldosa va en este color; si falta uno, el logo de siempre sobre gris. | No |
| Tipos de equipo de la marca | En el orden en que salen en la web. Arrastra las filas para cambiarlo; un tipo nuevo entra al final. | No |
| Logo | Con fondo transparente (PNG o WebP). En la página de la marca va sobre una placa oscura, porque los logos actuales del cliente son blancos. Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Logo para la baldosa | El logo que va sobre el «Color de la baldosa» (en el diseño, en blanco; Case y Caterpillar, con sus colores). PNG o WebP transparente. Comprueba que se lee bien sobre ese color. Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Fondo del encabezado | Opcional. Foto de obra a todo el ancho detrás del título de la página de la marca. Tamaño recomendado: 2.560 × 1.440 px (horizontal). | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

### Modelos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Como sale en la página del modelo. Ej. «Excavadora Caterpillar 320D». | Sí |
| Marca | Tiene que ser la marca del tipo de equipo de abajo. Si la cambias, vuelve a elegir el tipo. | Sí |
| Tipo de equipo | Solo aparecen los tipos de la marca elegida arriba. | Sí |
| Enlace en la tienda | Opcional. La dirección (https://…) de la página de este modelo en la tienda. Si lo dejas vacío, lleva a la tienda general (la del botón «Tienda» de la cabecera). | No |
| Código | Código del modelo, ej. 320D. | No |
| Serie | Solo si su tipo de equipo tiene series: el nombre de una de ellas, ej. «EX» o «ZAXIS». Vacío: el modelo sale en «Otros modelos». | No |
| Descripción | El texto de presentación de la página del modelo, junto a su foto. Del WordPress, tal cual. | No |
| Fotos | Puedes subir varias a la vez. Ordénalas arrastrando: la primera es la que sale en la página del modelo y al compartir. Tamaño recomendado: 1.600 px de ancho o más; la primera es la de la tarjeta. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Mostrar en la web | Desmarcado, el modelo desaparece de toda la web (listados del tipo y de la marca, buscador y sitemap) sin borrarse del panel, y su página lleva a la de su tipo. Vuelve al marcarlo. | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

### Textos de las páginas de repuestos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Título del encabezado (primera línea) | Ej.: «Repuestos para maquinaria pesada». La segunda línea es la marca. | No |
| Título de las categorías | Vacío: la franja de categorías no se pinta. | No |
| Título de los tipos de máquina | Vacío: no se pintan las tarjetas de tipos de máquina. | No |
| Texto del enlace de cada tarjeta | Ej.: «Ver todo». | No |
| Contacto: título | — | No |
| Contacto: subtítulo | Vacío: el formulario de contacto no se pinta. | No |
| Contacto: texto del botón | — | No |
| Testimonios: título | Vacío: los testimonios salen sin título (sin testimonios publicados, la sección no se pinta). | No |
| Testimonios: texto «Ver video» | — | No |
| ¿Por qué elegirnos?: título | Vacío: la sección no se pinta (tampoco sin foto). | No |
| ¿Por qué elegirnos?: foto | Foto de la columna izquierda. Sin foto, el bloque NO se pinta. | No |
| ¿Por qué elegirnos?: puntos | — | No |
| ¿Por qué elegirnos?: puntos › Título | — | Sí |
| ¿Por qué elegirnos?: puntos › Texto | — | Sí |
| ¿Por qué elegirnos?: frase de cierre | «{marca}» se sustituye por el nombre de la marca de la página. | No |
| ¿Por qué elegirnos?: texto del botón | — | No |

### Tipos de equipo

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Tipo de equipo | — | No |
| Marca | — | Sí |
| Descripción | Texto bajo el título de la página del tipo. También sirve de descripción en Google si no hay otra. | No |
| Series | Opcional. Solo si los modelos de este tipo se reparten por serie del fabricante (ej. EX y ZAXIS). La página de la marca pinta una tarjeta por serie, en este orden, y la del tipo agrupa los modelos. Cada modelo elige su serie en su ficha. | No |
| Series › Nombre de la serie | Como lo escribe el fabricante, ej. «EX» o «ZAXIS». | Sí |
| Otras entradas de la lista de modelos | Opcional. Modelos que se nombran en la lista de la página del tipo sin ser modelos de este tipo, con enlace a la ficha de otro modelo. Una entrada sin «Enlaza a la ficha de» no se muestra en la web: se guarda aquí por si un día tiene ficha. | No |
| Otras entradas de la lista de modelos › Texto | Tal como sale en la lista, ej. «Excavadora Caterpillar 326D2». | Sí |
| Otras entradas de la lista de modelos › Serie | Solo si el tipo tiene series: en cuál sale. Vacía: en «Otros modelos» (o en la lista, si el tipo no tiene series). | No |
| Otras entradas de la lista de modelos › Enlaza a la ficha de | Opcional. Vacío: el texto sale sin enlace. | No |
| Categorías en las páginas de sus modelos | Las categorías de repuestos que se muestran en la página de cada modelo de este tipo. Salen en el orden de Repuestos → Categorías técnicas (arrastrando), el mismo de todo el sitio. Vacío: no se muestra ninguna. | No |
| Modelos del tipo | En el orden en que salen en la web. Arrastra las filas para cambiarlo; un modelo nuevo entra al final. | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Cuelga de | Casi siempre vacío. Solo para conservar una dirección web antigua en la que este tipo colgaba de otro tipo de la misma marca: la página del tipo quedará bajo la de ese tipo. Cambiarlo cambia la dirección web (se crea la redirección). | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

## Lubricantes

### Líneas y productos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Marca | — | Sí |
| Enlace en el menú | Opcional. A dónde lleva esta categoría en el menú «Lubricantes» de la cabecera. Vacío, a su página. | No |
| Entradilla | Texto de la cabecera de su página, bajo el título. Vacío, la entradilla de la marca. | No |
| Descripción | — | No |
| Productos | En este orden en la página (se cambia arrastrando las filas). Nombre y grado tal como los publica el fabricante; no inventes especificaciones. Cada fila dice si el producto está oculto y si le falta la foto o la ficha técnica. | No |
| Productos › Nombre | Ej. «I-SINT». | Sí |
| Productos › Grado o variante | Ej. «0W-20» o «DOT 4». Opcional. | No |
| Productos › Grupo | Opcional. Los productos seguidos con el mismo grupo salen bajo ese subtítulo (p. ej. «Compresores»). | No |
| Productos › Foto del producto | La del envase, de frente y con el fondo blanco o transparente: sale en la tarjeta del producto. | No |
| Productos › Ficha técnica (PDF) | El PDF del fabricante. Sale como «Ficha técnica». | No |
| Productos › Descripción | — | No |
| Productos › Mostrar en la web | Desmarcado, el producto desaparece de la página de su línea (y de sus grupos y fichas) sin borrarse del panel. Vuelve al marcarlo. | No |
| Imagen | Foto de su tarjeta en la página de la marca. También la de la cabecera de su página si «Imagen de cabecera» está vacía. Tamaño recomendado: 1.200 × 900 px. | No |
| Imagen de cabecera | Opcional. Fondo de la cabecera de su página. Vacía, la «Imagen» de la línea; sin ninguna, fondo oscuro. Tamaño recomendado: 2.560 × 1.440 px (horizontal). | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Orden | Posición de la línea en la página de la marca y en el menú «Lubricantes» (1, 2, 3…). Vacío, después de las que tienen orden, por nombre. | No |

### Marcas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Entradilla | Resumen de una o dos líneas, bajo el título. | No |
| Descripción | — | No |
| Texto del selector de marcas | Una o dos líneas bajo el nombre, en el panel de esta marca del selector. Vacío, la primera frase de la entradilla. | No |
| Color principal de la marca | El color de acento de la página (botones, franjas, etiquetas): en ENI, el amarillo. El texto sobre él se pone solo en negro o blanco, el que mejor se lea. | No |
| Líneas de la marca | En el orden en que salen en la web. Arrastra las filas para cambiarlo; uno nuevo entra al final. | No |
| Logo | Tamaño recomendado: SVG, o PNG transparente de 600 px de ancho. | No |
| Foto del selector de marcas | La foto del panel de esta marca en la página de la categoría técnica «Lubricantes», teñida con el color principal de la marca. Vacía, la imagen de cabecera; sin ninguna, el panel en su color. Tamaño recomendado: 1.200 × 900 px. | No |
| Imagen de cabecera | Foto de fondo de la cabecera de la página. Opcional: sin ella, un fondo oscuro. Tamaño recomendado: 2.560 × 1.440 px (horizontal). | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Destino | «Otra web»: la marca no tiene página aquí (su dirección da «no encontrada» y no sale en el sitemap). En el menú de Lubricantes lleva a su «Enlace externo» en otra pestaña; mientras el enlace esté vacío, a la categoría «Lubricantes» (su panel lleva a la portada). | No |
| Enlace externo | La web de la marca, completa y con https://. Con «Otra web»: adónde lleva en el menú (vacía, a la categoría «Lubricantes», donde su «Ver productos» lleva a la portada). Con «Su página en este sitio»: «Ver todo» del menú y «Ver productos» del selector llevan a esta web en otra pestaña; su página de aquí sigue igual. | No |
| País de origen | Pinta su bandera junto al nombre en el menú de Lubricantes. Vacío, sin bandera. | No |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

## Blog

### Artículos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Título | — | Sí |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Categoría | En qué listado del blog aparece el artículo. | No |
| Categoría relacionada | Opcional. Una categoría de repuestos, de maquinaria usada o de maquinaria nueva: el final del artículo enlaza a ella. Vacío: se intenta deducir del título. | No |
| Fecha de publicación | Ordena el blog (lo más reciente primero) y es la fecha que ven los buscadores. | Sí |
| Fijar arriba | Marcado, el artículo sale primero en el blog y en su categoría, aunque haya otros más recientes. Con varios marcados, van primero todos, del más reciente al más antiguo. | No |
| Autor | Firma que aparece en el artículo. Vacío: «Partequipos». Con un nombre de persona, los buscadores lo leen como autor (persona); con «Partequipos», como la empresa. | No |
| Entradilla | Resumen para el índice y para la descripción social. | No |
| Imagen destacada | Se usa en el índice y como imagen social. | No |
| Contenido | — | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |

### Categorías del blog

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | — | Sí |
| Dirección web | Es la última parte de la dirección web de esta página. Se crea sola a partir del nombre. Después ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |
| Descripción | — | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |

## Páginas

### Páginas

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Título | — | Sí |
| Cómo se construye esta página | «Código» sirve para páginas que no encajan en los bloques, como las de una campaña. Solo lo cambian un administrador o quien tenga el permiso «Puede usar código». | No |
| Código de la página › Mostrar el título (h1) de la plantilla | Desmarcado, el título sigue en la página para Google y los lectores de pantalla, pero no se ve: tu HTML pone la portada. En el HTML no se puede usar h1 (solo h2 a h6). | No |
| Código de la página › HTML | HTML de la página, sin <html>, <head> ni <body>. Se permiten las etiquetas de texto y estructura (section, div, h2–h6, p, listas, tablas, enlaces e imágenes de «Fotos y archivos»: usa su botón «Copiar dirección»). No se permiten scripts, iframes, formularios propios, <style> ni eventos (onclick…): se quitan al guardar y abajo se dice qué y por qué. Componentes de la web: <pt-formulario tipo="contacto" titulo="…" boton="…"></pt-formulario> (formulario de solicitud), <pt-youtube id="ID-DEL-VÍDEO" titulo="…"></pt-youtube> (vídeo sin cookies que carga al pulsar) y <pt-boton-whatsapp texto="…" mensaje="…"></pt-boton-whatsapp> (botón con el WhatsApp de la empresa). Guía: docs/guia-editor.md, «Crear una página con código». | No |
| Código de la página › CSS | CSS de la página. Cada regla se encierra en este contenido: no afecta a la cabecera, al pie ni a otras páginas. Se permiten @media, @supports y @keyframes, y las variables del sitio (var(--color-marca), var(--espacio-seccion), var(--espacio-interno)…). Se quitan @import, @font-face, url() que no sean de «Fotos y archivos», position: fixed, z-index desde 50 y los selectores html, body y :root. Diseña en px como siempre: desde 1600 px de pantalla todo crece en proporción, como el resto de la web. | No |
| Código de la página › Lo que se quitó al guardar | Lo que la web quitó del HTML o del CSS en el último guardado, y por qué. Lo que se guarda y se pinta es lo de arriba, ya limpio. | No |
| Entradilla | Párrafo introductorio bajo el título. | No |
| Contenido | — | No |
| Secciones con ancla | — | No |
| Secciones con ancla › Título de la sección | — | Sí |
| Secciones con ancla › Ancla | Identificador del enlace, sin '#'. Debe copiarse EXACTO del sitio actual (distingue mayúsculas): 'taller', 'GARANTIA', 'Devoluciones'. | Sí |
| Secciones con ancla › Contenido de la sección | — | No |
| Bloques de la página | Opcional. Si añades bloques, la página se compone con ellos y dejan de mostrarse «Contenido» y «Secciones con ancla». | No |
| Bloques de la página › Cabecera con vídeo › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Cabecera con vídeo › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Cabecera con vídeo › Título | Es el título principal de la página (su <h1>). Úsalo una sola vez por página. | Sí |
| Bloques de la página › Cabecera con vídeo › Vídeo de fondo | En bucle y sin sonido; su póster se ve mientras carga y con «reducir movimiento». Opcional. | No |
| Bloques de la página › Cabecera con vídeo › Imagen de fondo | Se usa si no hay vídeo. Con vídeo, manda el póster del vídeo. | No |
| Bloques de la página › Presentación con imagen › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Presentación con imagen › Imagen | A un lado del texto (debajo en móvil). Si transmite información, como un mapa, cuida su texto alternativo. | No |
| Bloques de la página › Presentación con imagen › Animación (opcional) | Se reproduce una vez, en el sitio de la imagen, al llegar con el scroll. La imagen sigue haciendo falta: es lo que se ve con «reducir movimiento», si la animación no carga y lo que lee un lector de pantalla. Usa como imagen el último fotograma. | No |
| Bloques de la página › Presentación con imagen › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Presentación con imagen › Título | — | Sí |
| Bloques de la página › Presentación con imagen › Texto | — | No |
| Bloques de la página › Presentación con imagen › Texto del botón | — | No |
| Bloques de la página › Presentación con imagen › Enlace del botón | Una ruta del sitio (/…/) o una dirección https://. Vacío: sin botón. | No |
| Bloques de la página › Cifras › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Cifras › Cifras | El número cuenta desde cero al llegar con el scroll. | No |
| Bloques de la página › Cifras › Cifras › Prefijo | Ej. «+». | No |
| Bloques de la página › Cifras › Cifras › Número | Sin separadores: 10000. | Sí |
| Bloques de la página › Cifras › Cifras › Sufijo | Ej. «%» o «+». | No |
| Bloques de la página › Cifras › Cifras › Etiqueta | — | Sí |
| Bloques de la página › Franja con texto en movimiento › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Franja con texto en movimiento › Texto en movimiento | Se repite de lado a lado, tal como se escribe. Ej. «Marcas Aliadas». | Sí |
| Bloques de la página › Franja con texto en movimiento › Imagen de fondo | Decorativa. Es la primera del pase de fotos. | No |
| Bloques de la página › Franja con texto en movimiento › Más fotos de fondo | Opcional. Con alguna, la franja pasa de una foto a otra cada 5 s, empezando por la «Imagen de fondo». Decorativas. | No |
| Bloques de la página › Franja con texto en movimiento › Máquina recortada (PNG transparente) | Va delante del texto. Decorativa. Opcional. | No |
| Bloques de la página › Marcas aliadas › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Marcas aliadas › Título | — | Sí |
| Bloques de la página › Marcas aliadas › Imagen de fondo | Decorativa, tenue. Es la primera del pase de fotos. | No |
| Bloques de la página › Marcas aliadas › Más fotos de fondo | Opcional. Con alguna, el fondo pasa de una foto a otra con un fundido lento, empezando por la «Imagen de fondo». Decorativas. | No |
| Bloques de la página › Marcas aliadas › Tarjetas | Una por empresa, en este orden (arrástralas para reordenar). Cinco caben en una fila en pantalla ancha. | No |
| Bloques de la página › Marcas aliadas › Tarjetas › Nombre | — | Sí |
| Bloques de la página › Marcas aliadas › Tarjetas › Frase | Una línea corta sobre la foto. Opcional. | No |
| Bloques de la página › Marcas aliadas › Tarjetas › Logo | Va sobre blanco. Sin logo, se escribe el nombre. | No |
| Bloques de la página › Marcas aliadas › Tarjetas › Foto | Se tiñe con el color de la empresa. Decorativa. | No |
| Bloques de la página › Marcas aliadas › Tarjetas › Color de la empresa | Tiñe la foto y marca el foco y el botón al pasar el ratón. Vacío: gris oscuro. | No |
| Bloques de la página › Marcas aliadas › Tarjetas › Enlace a su web | Se abre en una pestaña nueva. Una dirección https://. | No |
| Bloques de la página › Tarjetas expandibles › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Tarjetas expandibles › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Tarjetas expandibles › Título | — | Sí |
| Bloques de la página › Tarjetas expandibles › Tarjetas | Una abierta y las demás plegadas; rotan cada 4 s. Con más de 4 las plegadas quedan muy estrechas. | No |
| Bloques de la página › Tarjetas expandibles › Tarjetas › Título | — | Sí |
| Bloques de la página › Tarjetas expandibles › Tarjetas › Texto | Se ve con la tarjeta abierta. | No |
| Bloques de la página › Tarjetas expandibles › Tarjetas › Imagen de fondo | — | No |
| Bloques de la página › Tarjetas expandibles › Tarjetas › Enlace | Una ruta del sitio (/…/) o una dirección https://. Opcional. | No |
| Bloques de la página › Tarjetas expandibles › Texto del botón | — | No |
| Bloques de la página › Tarjetas expandibles › Enlace del botón | Una ruta del sitio (/…/) o una dirección https://. Vacío: sin botón. | No |
| Bloques de la página › Galería › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Galería › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Galería › Título | Opcional. Sin título, la galería se anuncia solo a lectores de pantalla. | No |
| Bloques de la página › Galería › Imágenes | En este orden, en una rejilla. Cuida el texto alternativo de cada una. | No |
| Bloques de la página › Galería › Imágenes › Imagen | — | Sí |
| Bloques de la página › Vídeo de YouTube › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Vídeo de YouTube › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Vídeo de YouTube › Título | — | Sí |
| Bloques de la página › Vídeo de YouTube › Texto | — | No |
| Bloques de la página › Vídeo de YouTube › Enlace de YouTube | Se abre en una ventana desde youtube-nocookie.com, y solo al pulsar «reproducir»: hasta entonces no se carga nada de YouTube. | Sí |
| Bloques de la página › Vídeo de YouTube › Imagen de portada del vídeo | La que se ve antes de reproducir. Sin ella, un fondo oscuro con el botón. | No |
| Bloques de la página › Vídeo de YouTube › Descripción del vídeo de YouTube (opcional) | Texto del recuadro bajo el vídeo de YouTube en el carrusel. Solo lo usa el diseño «Servicio técnico». | No |
| Bloques de la página › Vídeo de YouTube › Vídeo del taller (opcional) | Un vídeo de «Vídeos» que se pinta junto al de YouTube, con sus controles y su póster. Solo lo usa el diseño «Servicio técnico». | No |
| Bloques de la página › Formulario de contacto › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Formulario de contacto › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Formulario de contacto › Título | — | Sí |
| Bloques de la página › Formulario de contacto › Texto | Opcional: una o dos líneas bajo el título. | No |
| Bloques de la página › Formulario de contacto › Texto del botón | Vacío: «Enviar solicitud». Las solicitudes llegan a «Solicitudes» del panel. | No |
| Bloques de la página › Proceso paso a paso › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › Proceso paso a paso › Antetítulo | Texto corto encima del título. Opcional. | No |
| Bloques de la página › Proceso paso a paso › Título | — | Sí |
| Bloques de la página › Proceso paso a paso › Entradilla | Opcional. Una frase bajo el título. | No |
| Bloques de la página › Proceso paso a paso › Pasos | En este orden; se numeran solos (01, 02, 03…). | No |
| Bloques de la página › Proceso paso a paso › Pasos › Nombre del paso | — | Sí |
| Bloques de la página › Proceso paso a paso › Pasos › Texto | — | Sí |
| Bloques de la página › Proceso paso a paso › Texto del botón | — | No |
| Bloques de la página › Proceso paso a paso › Enlace del botón | Una ruta del sitio (/…/) o una dirección https://. Vacío: sin botón. | No |
| Bloques de la página › Documento en visor › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#». Solo en los bloques de una página. | No |
| Bloques de la página › Documento en visor › Documento (PDF) | El PDF de «Documentos». Para verlo como libro tiene que tener sus «Páginas como imágenes»; sin ellas sale solo el enlace para descargarlo. | Sí |
| Bloques de la página › Documento en visor › Título | Opcional. Vacío: el nombre del documento. | No |
| Bloques de la página › HTML › Ancla | Opcional. Identificador para enlazar a este bloque, sin «#» (p. ej. «taller» para /servicio-tecnico/#taller). Cópialo exacto del sitio actual: distingue mayúsculas. | No |
| Bloques de la página › HTML › HTML | HTML de la página, sin <html>, <head> ni <body>. Se permiten las etiquetas de texto y estructura (section, div, h2–h6, p, listas, tablas, enlaces e imágenes de «Fotos y archivos»: usa su botón «Copiar dirección»). No se permiten scripts, iframes, formularios propios, <style> ni eventos (onclick…): se quitan al guardar y abajo se dice qué y por qué. Componentes de la web: <pt-formulario tipo="contacto" titulo="…" boton="…"></pt-formulario> (formulario de solicitud), <pt-youtube id="ID-DEL-VÍDEO" titulo="…"></pt-youtube> (vídeo sin cookies que carga al pulsar) y <pt-boton-whatsapp texto="…" mensaje="…"></pt-boton-whatsapp> (botón con el WhatsApp de la empresa). Guía: docs/guia-editor.md, «Crear una página con código». | No |
| Bloques de la página › HTML › CSS | CSS de la página. Cada regla se encierra en este contenido: no afecta a la cabecera, al pie ni a otras páginas. Se permiten @media, @supports y @keyframes, y las variables del sitio (var(--color-marca), var(--espacio-seccion), var(--espacio-interno)…). Se quitan @import, @font-face, url() que no sean de «Fotos y archivos», position: fixed, z-index desde 50 y los selectores html, body y :root. Diseña en px como siempre: desde 1600 px de pantalla todo crece en proporción, como el resto de la web. | No |
| Bloques de la página › HTML › Lo que se quitó al guardar | Lo que la web quitó del HTML o del CSS en el último guardado, y por qué. Lo que se guarda y se pinta es lo de arriba, ya limpio. | No |
| Hero de la portada › Diapositivas | — | No |
| Hero de la portada › Diapositivas › Mostrar título | Desmárcalo para dejar la foto limpia. El título sigue siendo obligatorio: no se ve, pero lo leen los lectores de pantalla y nombra la diapositiva. | No |
| Hero de la portada › Diapositivas › Mostrar texto circular | El texto que gira. Desmarcado, no se pinta aunque esté escrito. | No |
| Hero de la portada › Diapositivas › Mostrar recuadro de descripción | El recuadro de vidrio con el párrafo y el «+». Desmarcado, no se pinta ninguno de los dos. | No |
| Hero de la portada › Diapositivas › Título | Ej. «Potencia Hitachi LANDCROS». Se pinta en mayúsculas por diseño. Un salto de línea parte el título en varias líneas. Obligatorio aunque esté oculto: lo usan los lectores de pantalla. | Sí |
| Hero de la portada › Diapositivas › Escritorio: parte de arriba | Opcional. Solo a 1025 px o más, encima de la máquina. | No |
| Hero de la portada › Diapositivas › Escritorio: parte de abajo | Opcional. Solo a 1025 px o más, abajo, sobre la máquina. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Fuente | Vacía: Inter, la del sitio. Las demás son las que se suben en «Archivos › Fuentes». Solo se descarga si la diapositiva se ve. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Grosor | Vacío: 600. Con una fuente subida, solo cambia si la fuente es variable o es de ese grosor. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Tamaño en escritorio (px) | Pantallas de 1025 px o más. Si el título no cabe a lo ancho, se reduce solo. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Tamaño en tablet (px) | Pantallas de 768 a 1024 px. Si el título no cabe a lo ancho, se reduce solo. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Tamaño en móvil (px) | Pantallas de menos de 768 px. Si el título no cabe a lo ancho, se reduce solo. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Interlineado | Alto de cada línea, en veces el tamaño de la letra. Vacío: 1,4. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Interletrado (%) | Espacio entre letras, en % del tamaño. Vacío: 0. Negativo las junta. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Color | Vacío: blanco. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Mayúsculas y minúsculas | Vacío: todo en mayúsculas. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Alineación | Vacío: centrado. | No |
| Hero de la portada › Diapositivas › Tipografía del título › Horizontal en escritorio (%) | — | No |
| Hero de la portada › Diapositivas › Tipografía del título › Vertical en escritorio (%) | — | No |
| Hero de la portada › Diapositivas › Tipografía del título › Horizontal en tablet (%) | — | No |
| Hero de la portada › Diapositivas › Tipografía del título › Vertical en tablet (%) | — | No |
| Hero de la portada › Diapositivas › Tipografía del título › Horizontal en móvil (%) | — | No |
| Hero de la portada › Diapositivas › Tipografía del título › Vertical en móvil (%) | — | No |
| Hero de la portada › Diapositivas › Párrafo | El texto del recuadro de vidrio. No se muestra en móvil. | No |
| Hero de la portada › Diapositivas › Imagen de fondo | — | Sí |
| Hero de la portada › Diapositivas › Imagen de fondo para móvil (vertical) | Opcional. Recorte vertical (p. ej. 1080 × 1620) que se usa por debajo de 768 px. Si se deja vacío, se usa la de escritorio con su punto focal. | No |
| Hero de la portada › Diapositivas › Máquina recortada (PNG transparente) | Opcional: va delante del título. | No |
| Hero de la portada › Diapositivas › Posición de la máquina | «Sobre» cruza el título a 1025 px o más; en tablet y móvil va debajo. El título sigue en el texto de la página. | No |
| Hero de la portada › Diapositivas › Texto circular | Opcional. Gira despacio (quieto con «reducir movimiento» o al pausar). Decorativo: los lectores de pantalla no lo leen. | No |
| Hero de la portada › Diapositivas › Enlace del «+» | Ruta del sitio (/…) o https:// | No |
| Hero de la portada › Diapositivas › Nombre accesible del enlace | — | No |
| Barra de secciones (bajo el hero) › Botones | — | No |
| Barra de secciones (bajo el hero) › Botones › Texto | — | Sí |
| Barra de secciones (bajo el hero) › Botones › Lleva a la sección | — | Sí |
| Barra de secciones (bajo el hero) › Botones › Máquina del botón (PNG o WebP transparente) | Decorativa: la máquina recortada encima del texto. Vacía, la máquina de la sección a la que lleva. | No |
| Sección «Maquinaria pesada nueva» de la portada › Antetítulo | — | No |
| Sección «Maquinaria pesada nueva» de la portada › Título | — | No |
| Sección «Maquinaria pesada nueva» de la portada › Texto del botón | — | No |
| Sección «Maquinaria pesada nueva» de la portada › Enlace del botón | Una ruta del sitio (/…/) o una dirección https://. | No |
| Sección «Maquinaria pesada nueva» de la portada › Máquina de la sección (PNG o WebP transparente) | La retroexcavadora de perfil que va junto a las tarjetas (en el kit del cliente, la Case Utility Plus). Decorativa. Vacía, la sección sale sin máquina. | No |
| Sección «Maquinaria pesada nueva» de la portada › Foto de obra del fondo | Foto horizontal grande (1920 px o más), con el lado izquierdo ya fundido en blanco: título y tarjetas van encima. Decorativa. Vacía, fondo blanco. | No |
| Sección «Maquinaria pesada nueva» de la portada › Paisaje de las tarjetas de marca | Foto horizontal de montañas y terreno (2000 px o más) que va al pie de cada tarjeta, bajo la máquina, fundida con el color de la marca. Decorativa. Vacía, las tarjetas van solo con su color. | No |
| Sección «Maquinaria pesada usada» de la portada › Máquina de la cabecera (PNG o WebP transparente) | Decorativa: la máquina sobre el piso, con su reflejo (la misma imagen volteada). Opcional. | No |
| Sección «Maquinaria pesada usada» de la portada › Antetítulo | — | No |
| Sección «Maquinaria pesada usada» de la portada › Título | — | No |
| Sección «Maquinaria pesada usada» de la portada › Texto de la cabecera | — | No |
| Sección «Maquinaria pesada usada» de la portada › Alineación del texto de la cabecera | Cómo se alinea este texto en la web. Por defecto, a la izquierda. | No |
| Sección «Maquinaria pesada usada» de la portada › Ancho del texto de la cabecera | Hasta dónde se estira el texto hacia la derecha. Nunca pasa del borde de su columna; en el teléfono no cambia nada. En esta sección la columna ya es estrecha: solo «Estrecho» cambia el aspecto. | No |
| Sección «Maquinaria pesada usada» de la portada › Imagen del filtro «Excavadora» | La máquina recortada (PNG o WebP transparente) de la tarjeta de tipo. Opcional. | No |
| Sección «Maquinaria pesada usada» de la portada › Imagen del filtro «Otros» | La máquina recortada (PNG o WebP transparente) de la tarjeta del filtro. Opcional. | No |
| Sección «Maquinaria pesada usada» de la portada › Imagen del filtro de los aditamentos | El aditamento recortado (PNG o WebP transparente) de la tarjeta del filtro. Opcional. | No |
| Sección «Maquinaria pesada usada» de la portada › Filtro «Excavadora» | Tarjeta de tipo de la sección; lleva a la categoría «Excavadora» de usados. Vacío: «Excavadora». | No |
| Sección «Maquinaria pesada usada» de la portada › Filtro «Otros» | Tarjeta de tipo de la sección; lleva a la página «Otros» de usados. Vacío: «Otros». | No |
| Sección «Maquinaria pesada usada» de la portada › Filtro de los aditamentos | Tarjeta de tipo de la sección; lleva a la categoría «Aditamentos» de usados. Vacío: «Aditamentos». | No |
| Sección «Maquinaria pesada usada» de la portada › Frase de la cabecera | Bajo el título, antes del «Texto de la cabecera». Respeta los saltos de línea. Vacía, no se pinta. | No |
| Sección «Maquinaria pesada usada» de la portada › Alineación de la frase de la cabecera | Cómo se alinea este texto en la web. Por defecto, a la izquierda. | No |
| Sección «Maquinaria pesada usada» de la portada › Ancho de la frase de la cabecera | Hasta dónde se estira el texto hacia la derecha. Nunca pasa del borde de su columna; en el teléfono no cambia nada. En esta sección la columna ya es estrecha: solo «Estrecho» cambia el aspecto. | No |
| Sección «Maquinaria pesada usada» de la portada › Texto del botón de la cabecera | El botón lleva a la página de maquinaria usada. | No |
| Sección «Logos de marcas» de la portada › Título | — | No |
| Sección «Logos de marcas» de la portada › Final del título, en rojo | — | No |
| Sección «Logos de marcas» de la portada › Máquina (PNG o WebP transparente) | Decorativa: la máquina sobre el piso, por delante de la banda de logos. Opcional. | No |
| Sección «Logos de marcas» de la portada › Reflejo de la máquina | La imagen del reflejo, del kit del cliente (más alta que la máquina). Opcional. | No |
| Sección «Logos de marcas» de la portada › Logos | En este orden en el carrusel. PNG transparente, con el logo centrado en su lienzo. Si el nombre es el de una marca de repuestos, la portada usa el logo de esa marca (uno solo en todo el sitio). | No |
| Sección «Logos de marcas» de la portada › Logos › Logo | — | Sí |
| Sección «Logos de marcas» de la portada › Logos › Nombre de la marca | Es el texto alternativo del logo. | Sí |
| Sección «Venta de repuestos» de la portada › Antetítulo | — | No |
| Sección «Venta de repuestos» de la portada › Título | — | No |
| Sección «Venta de repuestos» de la portada › Palabra del título en rojo | Se pinta en rojo donde aparezca en el título (la primera vez). Vacía, o si el título no la lleva, todo el título va en negro. | No |
| Sección «Venta de repuestos» de la portada › Alineación del título | Cómo se alinea el título en la web. Por defecto, centrado. | No |
| Sección «Venta de repuestos» de la portada › Texto del botón bajo el título | Botón rojo entre el título y el texto, con la alineación del título. Vacío, no se pinta. | No |
| Sección «Venta de repuestos» de la portada › Enlace del botón bajo el título | Una ruta del sitio (/…/) o una dirección https://. | No |
| Sección «Venta de repuestos» de la portada › Texto bajo el título | Bajo el título. Cada línea es un párrafo (el diseño lleva dos: qué repuestos y para qué marcas). Vacío, no se pinta. | No |
| Sección «Venta de repuestos» de la portada › Alineación del texto bajo el título | Cómo se alinea este texto en la web. Por defecto, a la izquierda. | No |
| Sección «Venta de repuestos» de la portada › Ancho del texto bajo el título | Hasta dónde se estira el texto hacia la derecha. Nunca pasa del borde de su columna; en el teléfono no cambia nada. | No |
| Sección «Venta de repuestos» de la portada › Máquina de reserva de la barra de secciones | Ya no se pinta en esta sección (diseño v3 del cliente). Solo la usa el botón «Repuestos» de la barra de secciones de la portada cuando ese botón no tiene imagen propia. | No |
| Sección «Marcas de repuestos» de la portada › Antetítulo | — | No |
| Sección «Marcas de repuestos» de la portada › Título | — | No |
| Sección «Marcas de repuestos» de la portada › Final del título, en rojo | — | No |
| Sección «Marcas de repuestos» de la portada › Marcas de la banda | Qué logos salen en la banda y en qué orden: de izquierda a derecha, el de esta lista (arrastra las filas para cambiarlo). Con «Añadir» eliges una «Marca de repuestos» (su logo y su página) o un «Logo libre» (un fabricante que no es marca de repuestos, como Donaldson: su logo, su nombre y un enlace si quieres). Si la dejas vacía, salen todas las marcas de repuestos por orden alfabético. | No |
| Sección «Marcas de repuestos» de la portada › Marcas de la banda › Marca de repuestos › Marca | Sale con su logo de siempre y lleva a la página de la marca. | Sí |
| Sección «Marcas de repuestos» de la portada › Marcas de la banda › Logo libre › Logo (PNG o WebP con fondo transparente) | Súbelo antes en «Archivos → Imágenes». Sale a la misma altura que los demás logos de la banda. Si el fabricante te lo da en SVG, conviértelo antes a PNG transparente: «Imágenes» no admite SVG. | Sí |
| Sección «Marcas de repuestos» de la portada › Marcas de la banda › Logo libre › Nombre del fabricante | Por ejemplo, «Donaldson». Es el texto alternativo del logo: lo leen los lectores de pantalla y los buscadores. | Sí |
| Sección «Marcas de repuestos» de la portada › Marcas de la banda › Logo libre › Enlace (opcional) | Una ruta del sitio (p. ej. /repuestos-maquinaria-pesada-colombia/…/) o una dirección https:// de otro sitio, que se abre en otra pestaña. Vacío: el logo no es un enlace. | No |
| Sección «Marcas de repuestos» de la portada › Máquina (PNG o WebP transparente) | Decorativa: la máquina a la izquierda, por delante de la banda de logos (hoy, la Yanmar ViO80). Opcional. | No |
| Sección «Marcas de repuestos» de la portada › Tamaño de la máquina (%) | Entre 60 y 100. 100 es el tamaño del diseño original; por defecto, 100. Solo desde portátil: en el teléfono no cambia. | No |
| Sección «Nuestra Compañía» de la portada › Vídeo de fondo | En bucle y sin sonido. MP4 H.264 de 8 bits, máximo 4 MB. | No |
| Sección «Nuestra Compañía» de la portada › Imagen de fondo (si no hay vídeo) | Se ve solo cuando no hay vídeo. Una foto horizontal; se recorta para llenar la tarjeta. | No |
| Sección «Nuestra Compañía» de la portada › Vídeo de YouTube del botón «reproducir» | Opcional. Se abre en una ventana, desde youtube-nocookie.com, solo al pulsar. | No |
| Sección «Nuestra Compañía» de la portada › Título | — | No |
| Sección «Nuestra Compañía» de la portada › Texto | — | No |
| Sección «Nuestra Compañía» de la portada › Texto en movimiento | — | No |
| Sección «Nuestra Compañía» de la portada › Enlace del texto en movimiento | Una ruta del sitio (/…/) o una dirección https://. | No |
| Sección «Catálogo» de la portada › Título | — | No |
| Sección «Catálogo» de la portada › Texto del botón de catálogo | — | No |
| Sección «Catálogo» de la portada › Enlace del botón de catálogo | Una ruta del sitio (/…/) o una dirección https://. | No |
| Sección «Catálogo» de la portada › Texto del botón de WhatsApp | El número sale de la configuración de la empresa. | No |
| Sección «Sedes» de la portada › Título (solo para lectores de pantalla) | ux-9 no pinta título en esta sección; este lo leen los lectores de pantalla. | No |
| Sección «Testimonios» de la portada › Título | — | No |
| Sección «Testimonios» de la portada › Texto del botón de vídeo | — | No |
| Sección «Preguntas frecuentes» de la portada › Imagen de la tarjeta | La foto de fondo de la tarjeta de la izquierda, con el título, el texto y el botón encima (un velo oscuro asegura que se lean). Una foto, no un recorte; se ajusta a la tarjeta con su punto focal. Sin foto, la tarjeta va en oscuro. | No |
| Sección «Preguntas frecuentes» de la portada › Título | — | No |
| Sección «Preguntas frecuentes» de la portada › Introducción | — | No |
| Sección «Preguntas frecuentes» de la portada › Texto del botón | — | No |
| Sección «Preguntas frecuentes» de la portada › Enlace del botón | Una ruta del sitio (/…/) o una dirección https://. | No |
| Foto de fondo del encabezado | Opcional. Foto a todo el ancho detrás del título, con un velo oscuro para que se lea. Sin ella, el encabezado queda en un tono oscuro. Tamaño recomendado: 2.560 × 1.440 px (horizontal). | No |
| Buscadores y redes sociales › Título para buscadores | — | No |
| Buscadores y redes sociales › Descripción para buscadores | — | No |
| Buscadores y redes sociales › Imagen al compartir en redes | — | No |
| Diseño | «Servicio técnico» compone los bloques con su diseño propio, por su ancla: taller, alistamiento, posventa, Siniestros y contacto. | No |
| Dirección web | La dirección de la página: minúsculas sin tildes ni ñ, números y guiones, con «/» entre tramos y sin barras al principio ni al final. Ej.: «nosotros» o «nosotros/trabaja-con-nosotros». La portada usa «inicio». No puede empezar por una sección propia de la web (maquinaria-pesada, repuestos-maquinaria-pesada-colombia, lubricantes, noticias, buscar…) ni ser el origen de una redirección. Después de crearla ya no se puede cambiar; si tiene una errata, pide a un administrador el permiso «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá llevando a la nueva. | Sí |

## Empresa y sedes

### Sedes

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Nombre de la sede. La ficha dice «Sede <nombre>». Ej. «Bogotá», «Antioquia». | Sí |
| Ciudad | Ej. «Medellín» en la sede Antioquia. | Sí |
| Departamento | Ej. «Antioquia». Etiqueta: «Ciudad, Departamento». | Sí |
| Latitud | — | Sí |
| Longitud | — | Sí |
| Líneas de negocio | Cada línea con su dirección y, si se tiene, su enlace de Google Maps. Ej. Maquinaria · Diagonal 16 # 96 G – 85. Puede quedar vacía mientras se consiguen los datos de la sede: entonces solo sale su nombre y su punto en el mapa. | No |
| Líneas de negocio › Línea | — | Sí |
| Líneas de negocio › Municipio | Solo si no es el de la sede. Ej. «Guarne» en Antioquia. | No |
| Líneas de negocio › Dirección | — | Sí |
| Líneas de negocio › Teléfono | Opcional: en ux-9, tres sedes no tienen teléfono. Con indicativo. Ej. (601) 492 62 60. | No |
| Líneas de negocio › Enlace de Google Maps | Opcional, y lo más exacto para «Ver en Google Maps». Cómo copiarlo: abre Google Maps, busca el sitio y haz clic en él, pulsa «Compartir» y luego «Copiar enlace», y pégalo aquí (empieza por https://maps.app.goo.gl/). Si lo dejas vacío, el botón usa las coordenadas de abajo y, si tampoco hay, busca la dirección escrita, que a veces lleva a otro sitio. | No |
| Líneas de negocio › Coordenadas | Opcional: solo se usan si no hay enlace. Latitud y longitud con punto decimal, separadas por una coma. Ej. 4.6467, -74.1287. Cómo copiarlas: en Google Maps, clic derecho sobre el punto exacto y clic en los números que salen arriba del menú. | No |
| Foto | Tamaño recomendado: 1.200 × 900 px. | No |
| Tipo de sede | En el mapa, la principal lleva un punto más grande con doble círculo y la secundaria uno más pequeño con un solo círculo. La lista dice de cuál se trata. | No |
| Orden | Menor primero. | No |

### Trabaja con nosotros

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Leer vacantes de Buk | Desmarcada, la página no lee Buk y muestra solo el aviso de que no hay vacantes con el enlace al portal de empleo de Buk. El cambio se ve en la siguiente visita. | No |
| Última lectura correcta | Las vacantes que se ven en la página son las de esta lectura. | No |
| Vacantes en esa lectura | — | No |
| Último intento | — | No |
| Error del último intento | Vacío: salió bien. Con texto: la lectura falló y la página sigue con la última lectura correcta. | No |

## Fotos y archivos

### Documentos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre del documento | Para el panel. Ej. «Ficha técnica Hitachi LANDCROS ZX130-7H». | Sí |
| Páginas como imágenes | Una imagen por página, en orden, para el «Documento en visor». Las genera el script al importar el PDF; si cambias el PDF, hay que volver a generarlas. Vacío: el visor muestra solo el enlace de descarga. | No |

### Imágenes

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Texto alternativo | Describe lo que se ve, como se lo contarías a alguien por teléfono: «Excavadora Hitachi LANDCROS ZX200 trabajando en una obra». Ni «foto1», ni «imagen», ni el nombre del fichero. | Sí |

### Vídeos

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Qué muestra el vídeo | Para quien no lo ve. Aunque sea decorativo, dilo aquí: es lo que queda en el panel. | Sí |
| Imagen de póster | Lo que se ve antes de cargar, con «reducir movimiento» activado, al pausar y si el vídeo no se puede reproducir. | Sí |
| Es decorativo (no aporta información) | Un vídeo de fondo sin información se oculta a los lectores de pantalla. | No |

## Configuración

### Animaciones (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Qué muestra la animación | Para el panel. Lo que lee un lector de pantalla es el texto alternativo de la imagen fija del bloque. | Sí |
| Ancho (px) | Lo lee del fichero al subirlo. | No |
| Alto (px) | — | No |

### Apariencia del panel (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Imagen de la pantalla de acceso | La que sale a la izquierda de la pantalla para entrar al panel, solo en computador. Mejor una imagen cuadrada o vertical y oscura, porque lleva texto blanco encima. Si la dejas vacía, sale un fondo rojo degradado. | No |

### Buscador del sitio (sinónimos)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Sinónimos propios | Una línea por grupo, con las palabras separadas por «=» o por comas. Por ejemplo: «dientes = gets = cuchillas». Quien escriba cualquiera de ellas encontrará también lo de las demás. Ya vienen incluidos los más comunes (retro, pala, aceite, rodaje, filtro…). | No |
| Guardar las búsquedas sin resultado | Marcada, se guarda el texto de lo que nadie encontró y cuántas veces se repitió (nunca datos de quien busca). Desmarcada, no se guarda nada. | No |

### Buscadores e imágenes del sitio

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Contacto de la empresa › Teléfono | — | No |
| Contacto de la empresa › WhatsApp | Si lo dejas vacío, se usa el teléfono. | No |
| Contacto de la empresa › Correo de contacto | — | No |
| Contacto de la empresa › Dirección | — | No |
| Contacto de la empresa › Ciudad | — | No |
| Contacto de la empresa › Redes sociales | La dirección completa de cada perfil oficial. En el pie salen LinkedIn, X, Facebook, Instagram, TikTok y YouTube, en el orden en que estén aquí; las demás solo las leen los buscadores. | No |
| Contacto de la empresa › Redes sociales › Dirección | — | Sí |
| Horario de atención | Un tramo por grupo de días con el mismo horario. Ejemplo: lunes a viernes de 08:00 a 17:30. | No |
| Horario de atención › Días | — | Sí |
| Horario de atención › Abre | — | Sí |
| Horario de atención › Cierra | — | Sí |
| Logo | Sale en la cabecera, el pie y la información que leen los buscadores (y al compartir en redes, si no hay imagen al compartir por defecto). Usa un PNG con fondo transparente y letras oscuras, de al menos 520 px de ancho. Si lo dejas vacío, se usa el logo de siempre. | No |
| Imagen al compartir por defecto | La que sale al compartir en redes (WhatsApp, Facebook, LinkedIn…) las páginas que no tienen imagen propia. Usa una imagen opaca, sin transparencia, de 1200 × 630 px. Si la dejas vacía, se usa el logo. | No |

### Búsquedas sin resultado

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Lo que buscaron | — | Sí |
| Veces | Cuántas veces se buscó sin encontrar nada. | No |
| Última vez | — | No |

### Cabecera y menú

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Enlaces del menú | Hasta 8, en el orden de la barra (escritorio y móvil). Si en escritorio no caben todos, los últimos pasan a un desplegable «Más» al final de la barra; en el móvil salen todos en lista. Un enlace a otro sitio (https://), como la tienda, sale como botón oscuro en su sitio de la barra y se abre en una pestaña nueva. Desmarca «Mostrar» para quitarlo sin borrarlo, o para crearlo antes de tener su enlace: oculto, no ocupa sitio. | No |
| Enlaces del menú › Mostrar en el menú | — | No |
| Enlaces del menú › Texto | — | Sí |
| Enlaces del menú › Enlace | Una ruta del sitio (/…/) o https:// (otro sitio: pestaña nueva). Puede quedar vacío si la fila está oculta. | No |
| Búsqueda de la tienda | Opcional. La dirección de la búsqueda de la tienda, terminada en el parámetro de la consulta, por ejemplo https://tienda.partequipos.com/catalogsearch/result/?q= . Los botones «Ver en la tienda» de repuestos le añaden el nombre del repuesto (sin «para maquinaria pesada») y abren esa búsqueda, salvo los que tengan su propio «Enlace en la tienda». Si lo dejas vacío, van a la tienda general (el enlace «Tienda» del menú). | No |
| Texto del botón | — | No |
| Enlace del botón | — | No |
| Desplegable «Maquinaria pesada»: apartados | Lo que sale al desplegar «Maquinaria pesada», en escritorio y en el móvil. Arrastra las filas para ordenarlas y desmarca «Mostrar» para quitar una sin borrarla. Una «lista automática» se llena sola con el catálogo, en el orden de su colección; un «enlace fijo» lleva a la dirección que escribas. «Aditamentos» solo sale si existe esa marca de maquinaria nueva. Si borras todas las filas, vuelve el menú de siempre. | No |
| Desplegable «Maquinaria pesada»: apartados › Mostrar en el menú | — | No |
| Desplegable «Maquinaria pesada»: apartados › Nombre visible | — | Sí |
| Desplegable «Maquinaria pesada»: apartados › Tipo | — | Sí |
| Desplegable «Maquinaria pesada»: apartados › Enlace | Una ruta del sitio (/…/) o https://. | No |
| Desplegable «Repuestos»: apartados | Lo que sale al desplegar «Repuestos», en escritorio y en el móvil. Arrastra las filas para ordenarlas y desmarca «Mostrar» para quitar una sin borrarla. Una «lista automática» se llena sola con el catálogo, en el orden de su colección; un «enlace fijo» lleva a la dirección que escribas. La política de garantías es un enlace fijo: cambia aquí su texto o su enlace. Si borras todas las filas, vuelve el menú de siempre. | No |
| Desplegable «Repuestos»: apartados › Mostrar en el menú | — | No |
| Desplegable «Repuestos»: apartados › Nombre visible | — | Sí |
| Desplegable «Repuestos»: apartados › Tipo | — | Sí |
| Desplegable «Repuestos»: apartados › Enlace | Una ruta del sitio (/…/) o https://. | No |
| Desplegable «Lubricantes»: apartados | Lo que sale al desplegar «Lubricantes», en escritorio y en el móvil. Arrastra las filas para ordenarlas y desmarca «Mostrar» para quitar una sin borrarla. Una «lista automática» se llena sola con el catálogo, en el orden de su colección; un «enlace fijo» lleva a la dirección que escribas. En «marcas de lubricantes» sale un apartado por marca, con el nombre de la marca: el «Nombre visible» de esa fila solo se ve aquí. Si borras todas las filas, vuelve el menú de siempre. | No |
| Desplegable «Lubricantes»: apartados › Mostrar en el menú | — | No |
| Desplegable «Lubricantes»: apartados › Nombre visible | — | Sí |
| Desplegable «Lubricantes»: apartados › Tipo | — | Sí |
| Desplegable «Lubricantes»: apartados › Enlace | Una ruta del sitio (/…/) o https://. | No |

### Correo de los formularios

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Correo para solicitudes | A este correo llega el aviso de cada formulario de contacto, cotización y «Avísame cuando llegue una». Vacío, el correo de contacto de «SEO y datos de la empresa». Solo cuenta en el sitio publicado. | No |
| Correo para hojas de vida | A este correo llegan las hojas de vida de «Trabaja con nosotros» («Enviar HV»), con el PDF adjunto (no se guarda en el sitio). Vacío, el correo para solicitudes. Solo cuenta en el sitio publicado. | No |
| Buzón de pruebas | Solo para administradores. A este correo llegan los avisos y la respuesta automática de los formularios en los PREVIEWS (nunca en el sitio publicado, donde este campo no se usa): la base de un preview es una copia con correos reales, así que allí no se escribe a nadie más. Vacío, se usa la variable SOLICITUDES_EMAIL_TO de Vercel; sin ninguna, no se envía nada. | No |
| Enviar la respuesta automática | — | No |
| Asunto | — | No |
| Texto | Texto simple. No incluye el mensaje que escribió el visitante. | No |
| smtpPanel › Servidor | El servidor de correo saliente (SMTP) de la cuenta. | No |
| smtpPanel › Cifrado | «Ninguno» solo si el proveedor no admite otro: la contraseña podría viajar sin cifrar. | No |
| smtpPanel › Puerto | Vacío: 587 con STARTTLS, 465 con SSL/TLS y 25 sin cifrado. | No |
| smtpPanel › Usuario | Normalmente, el correo completo de la cuenta que envía. | No |
| smtpPanel › Contraseña | — | No |
| smtpPanel › Correo del remitente | Desde qué dirección salen los avisos (la cuenta tiene que poder enviar como ella). | No |
| smtpPanel › Nombre del remitente | Vacío: «Partequipos». | No |

### Fuentes (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Nombre | Cómo aparece en la lista de fuentes del hero (p. ej. «Helvetica Neue Bold»). Solo para el panel. | Sí |
| Formato | Se rellena solo al subir el fichero. OTF sale como TTF. | No |

### Pie de página

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Lema de la tarjeta roja | — | Sí |
| Texto del botón de WhatsApp | El número sale de la configuración de la empresa. | Sí |
| Frase destacada de la empresa | — | No |
| Texto de la empresa | — | No |
| Columnas de enlaces | — | No |
| Columnas de enlaces › Título | — | Sí |
| Columnas de enlaces › Enlaces | — | No |
| Columnas de enlaces › Enlaces › Texto | — | Sí |
| Columnas de enlaces › Enlaces › Tipo | — | Sí |
| Columnas de enlaces › Enlaces › Destino | Ruta del sitio (/…) o https://. Una dirección https:// de otro sitio se abre en una pestaña nueva. | No |
| Columnas de enlaces › Enlaces › Documento | El PDF de «Documentos». Se abre en el visor si tiene sus páginas como imágenes. | No |
| Enlaces legales | — | No |
| Enlaces legales › Texto | — | Sí |
| Enlaces legales › Enlace | — | Sí |
| Imagen decorativa | Opcional. Máquina recortada (PNG transparente) que asoma sobre la esquina derecha de la tarjeta roja, solo en escritorio. Vacío: la tarjeta sin imagen. Tamaño recomendado: PNG o WebP transparente, 1.600 px de ancho. | No |

### Redirecciones (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Desde (ruta origen) | Ruta antigua, empezando por «/». Ej: /repuestos-viejo/modelo-x | Sí |
| Hacia (ruta destino) | Ruta vigente o URL absoluta a la que se redirige. | Sí |
| Tipo | 301 salvo que la redirección sea realmente temporal. | Sí |
| Origen | Cómo se creó esta redirección. Las automáticas no deben editarse a la ligera. | Sí |
| Notas | — | No |
| Estado del destino | Lo actualiza el equipo técnico al revisar las redirecciones. «Sin contenido» es normal mientras se migra; «No corresponde a ninguna ruta» hay que corregirlo antes de publicar. | No |

### Registro de actividad (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Acción | — | Sí |
| Tipo | — | Sí |
| Dónde | La colección o el global (su nombre interno). | Sí |
| Documento | — | No |
| Título del documento | El título en el momento del cambio. Vacío en Solicitudes, Respuestas y Usuarios (datos personales). | No |
| Campos que cambiaron | Solo los nombres, nunca el contenido. | No |
| Usuario | — | No |
| Rol en ese momento | — | No |

### Textos de las páginas índice

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Página «Repuestos para maquinaria pesada» › Antetítulo | — | No |
| Página «Repuestos para maquinaria pesada» › Título | — | No |
| Página «Repuestos para maquinaria pesada» › Texto de presentación | — | No |
| Página «Repuestos para maquinaria pesada» › Foto de fondo del encabezado | Opcional. Foto de obra a todo el ancho; sin ella, el encabezado queda en un tono oscuro. | No |
| Página «Repuestos para maquinaria pesada» › Tarjetas | Hasta seis, de tres en tres (la última fila, centrada). Cada una lleva un título, la página a la que lleva y, si se quiere, una foto (sin foto, la tarjeta se pinta solo con el título). | No |
| Página «Repuestos para maquinaria pesada» › Tarjetas › Título | — | Sí |
| Página «Repuestos para maquinaria pesada» › Tarjetas › Enlace | Ruta del sitio (/…) o https:// | Sí |
| Página «Repuestos para maquinaria pesada» › Tarjetas › Foto | Opcional. Horizontal, de unos 800 × 530 píxeles. | No |
| Página «Repuestos para maquinaria pesada» › Tarjetas › Mostrar en la web | Desmarcada, la tarjeta no se pinta, pero se conserva para volver a mostrarla. | No |
| Página «Categorías técnicas» de repuestos › Foto de fondo del encabezado | Opcional. Foto de obra a todo el ancho; sin ella, la del encabezado de la primera marca de repuestos que lo tenga. | No |
| Página «Maquinaria pesada nueva» (índice de tipos) › Foto de fondo del encabezado | Opcional. Foto de obra horizontal a todo el ancho (mejor de 1920 px o más), con zona tranquila donde va el título. Sin ella, la del encabezado de la primera marca de repuestos que lo tenga. | No |
| Página «Maquinaria pesada» › Antetítulo | — | No |
| Página «Maquinaria pesada» › Título | — | No |
| Página «Maquinaria pesada» › Texto de presentación | — | No |
| Página «Maquinaria pesada» › Foto de fondo del encabezado | Opcional. Foto de obra a todo el ancho; sin ella, el encabezado queda en un tono oscuro. | No |
| Página «Maquinaria pesada» › Tarjetas | Hasta seis, de tres en tres (la última fila, centrada). Cada una lleva un título, la página a la que lleva y, si se quiere, una foto (sin foto, la tarjeta se pinta solo con el título). | No |
| Página «Maquinaria pesada» › Tarjetas › Título | — | Sí |
| Página «Maquinaria pesada» › Tarjetas › Enlace | Ruta del sitio (/…) o https:// | Sí |
| Página «Maquinaria pesada» › Tarjetas › Foto | Opcional. Horizontal, de unos 800 × 530 píxeles. | No |
| Página «Maquinaria pesada» › Tarjetas › Mostrar en la web | Desmarcada, la tarjeta no se pinta, pero se conserva para volver a mostrarla. | No |
| Página «Maquinaria pesada usada» › Antetítulo | — | No |
| Página «Maquinaria pesada usada» › Título | — | No |
| Página «Maquinaria pesada usada» › Texto de presentación | — | No |
| Página «Maquinaria pesada usada» › Foto de fondo del encabezado | Opcional. Foto de obra a todo el ancho; sin ella, la misma de respaldo que «Maquinaria pesada». | No |
| Página «Maquinaria pesada usada» › Página de una categoría o marca sin unidades | «Provisional»: «Por ahora no hay unidades disponibles», con enlace a Contáctanos y WhatsApp. «Diseño propio»: el nuestro, con alternativas y «Avísame»; aprobado por dirección como excepción (2026-10-19), es el elegido en el sitio publicado. | Sí |
| Página «Otros» de maquinaria usada › Antetítulo | — | No |
| Página «Otros» de maquinaria usada › Título | Vacío: «Otra maquinaria pesada usada». | No |
| Página «Otros» de maquinaria usada › Texto de presentación | — | No |
| Página «Otros» de maquinaria usada › Foto de fondo del encabezado | Opcional. Foto de obra a todo el ancho; sin ella, la misma de respaldo que «Maquinaria pesada». | No |
| Página «Otros» de maquinaria usada › Imagen de la tarjeta «Otros» | Opcional. La foto de la tarjeta «Otros» en la página «Maquinaria pesada usada». Vacía, sale la primera foto de la unidad más reciente de las categorías agrupadas. | No |
| Página «Lubricantes» (la general) › Antetítulo | — | No |
| Página «Lubricantes» (la general) › Título | — | No |
| Página «Lubricantes» (la general) › Foto de fondo del encabezado | Opcional. Sin ella, el encabezado queda en un tono oscuro. | No |
| Página «Lubricantes» (la general) › Título junto al formulario | — | No |
| Página «Lubricantes» (la general) › Texto junto al formulario | Un párrafo por línea en blanco. Vacío, el texto del diseño. | No |
| Página «Lubricantes» (la general) › Marca destacada | Su logo (el de la marca en el panel) y el botón llevan a su página. Vacía, la primera marca de lubricantes. | No |
| Página «Lubricantes» (la general) › Texto del botón | — | No |
| Página «Trabaja con nosotros» › Antetítulo | — | No |
| Página «Trabaja con nosotros» › Título | — | No |
| Página «Trabaja con nosotros» › Foto de fondo del encabezado | Opcional. Sin ella, el encabezado queda en un tono oscuro. | No |
| Página «Trabaja con nosotros» › Título sobre las vacantes | — | No |
| Página «Trabaja con nosotros» › Texto sobre las vacantes | Vacío, el texto del diseño («Buscamos profesionales que…»). | No |
| Blog › Foto de fondo del encabezado del índice | Opcional. Foto a todo el ancho detrás de «Partequipos · Nuestro Blog» en /noticias/ y en las categorías del blog; sin ella, el encabezado oscuro de siempre. | No |
| Página «Contáctanos» › Antetítulo | — | No |
| Página «Contáctanos» › Título | — | No |
| Página «Contáctanos» › Título de los canales adicionales | — | No |
| Página «Contáctanos» › Etiqueta del teléfono | — | No |
| Página «Contáctanos» › Etiqueta del correo | — | No |
| Página «Contáctanos» › Etiqueta de la dirección | — | No |
| Página «Contáctanos» › Título del horario de atención | — | No |
| Página «Contáctanos» › Foto junto al formulario | Opcional. Vertical, en una tarjeta redondeada. | No |
| Página «Contáctanos» › Máquina decorativa | Opcional. Máquina recortada (PNG o WebP con transparencia) que asoma tras las tarjetas de canales. | No |

### Usuarios (solo administradores)

| Campo | Ayuda | Obligatorio |
| --- | --- | --- |
| Rol | El editor no puede crear usuarios, cambiar roles ni borrar registros. Solo un administrador cambia este campo. | Sí |
| Puede cambiar direcciones web ya publicadas | Permite cambiar la dirección web de lo que ya está publicado. Úsalo solo para corregir erratas: la dirección antigua seguirá llevando a la nueva, pero Google tarda en enterarse. | No |
| Puede usar código | Permite crear y editar páginas en modo «Código» (HTML y CSS) y el bloque «HTML». La web limpia el código al guardar, pero un error de diseño se ve en todo el sitio: dalo solo a quien sepa HTML. | No |

