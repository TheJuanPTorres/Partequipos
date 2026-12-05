# Maquinaria nueva: añadir y editar un equipo

<!-- Registro interno: verificado contra src/collections/EquipoNuevo.ts, MarcaMaquinaria.ts, TipoMaquinaria.ts, CategoriaMaquinaria.ts, src/lib/maquinaria/fichaTecnica.ts y src/lib/panel/accionesEnBloque.ts. Probado en el preview: PENDIENTE. -->

Un **equipo nuevo** es una máquina del catálogo de las marcas que Partequipos distribuye, como «Excavadora Hitachi LANDCROS ZX130-5B». Cada equipo tiene su ficha en la web, con fotos, descripción, datos destacados y ficha técnica.

## Para qué sirve

Con esta guía añades un equipo al catálogo, lo completas y lo muestras u ocultas cuando haga falta.

## Antes de empezar

- La **marca** y el **tipo de equipo** del equipo tienen que existir ya. Los hay en **Maquinaria › Marcas (nuevas)** y **Maquinaria › Tipos de máquina**. Si falta alguno, créalo primero.
- Ten a mano: nombre, código del fabricante, fotos (JPEG, PNG o WebP), descripción y los datos técnicos **oficiales** del fabricante. No inventes datos: si no hay dato oficial, se deja fuera.

<!-- ayuda: equipos-nuevos -->

## Pasos: añadir un equipo

1. Entra a **Maquinaria › Máquinas nuevas** y pulsa **Crear**. También sirve **Añadir una máquina nueva** en **Lo más habitual** de la portada del panel.
2. Escribe el **Nombre**: tipo, marca y referencia, como saldrá en el título de la ficha («Excavadora Hitachi LANDCROS ZX130-5B»). En un aditamento, algo como «Martillo para Excavadoras».
3. Elige la **Marca** y después el **Tipo de equipo**. Solo aparecen los tipos de esa marca. Si cambias la marca, vuelve a elegir el tipo.
4. Escribe el **Código / referencia** del fabricante («ZX130-5B»).
5. Escribe el **Peso operativo (kg)** en kilogramos y sin puntos: 8400 para 8,4 toneladas. Sirve para filtrar y ordenar; si lo dejas vacío, el equipo no sale en los filtros de peso.
6. Escribe la **Entradilla**: un resumen de una o dos líneas bajo el título.
7. Escribe la **Descripción comercial**, y los **Puntos destacados**: ventajas o argumentos de venta, uno por línea.
8. En la pestaña **Fotos**, sube las fotos y arrástralas para ordenarlas. La primera es la portada y también la imagen que sale al compartir el enlace en redes.
9. Pulsa **Guardar**.

![Ficha de un equipo nuevo](capturas/panel-nueva-1.jpg)

<!-- ayuda: atributos-ficha, ficha-producto -->

## Pasos: la ficha técnica y los datos destacados

1. En **Ficha técnica**, pulsa para añadir filas. Cada una tiene **Etiqueta** («Peso operativo»), **Valor** con su unidad («20.500 kg») y, opcionalmente, **Destacar** e **Icono**.
2. Marca **Destacar** en las filas que quieras ver junto al título de la ficha, con su icono. **Máximo 4.** Si marcas más, el panel dice «Solo caben 4 datos destacados en la ficha y hay N marcados. Quita «Destacar» en N−4.»
3. Si prefieres elegir tú los datos que salen junto al título (hasta 5), usa **Atributos destacados**: elige el atributo y escribe solo el valor. Si no pones ninguno, la ficha enseña los de siempre, sacados de la **Ficha técnica**.
4. Si tienes el PDF completo, súbelo en **Ficha técnica completa (PDF)** (máximo 30 MB). Sale como «Descargar ficha técnica completa»; sin documento, el botón no aparece.
5. Si tienes una vista 360, pega su enlace (empieza por `https://`) en **Vista 360 (enlace)**. Sale el botón «Ver en vista 360».

## Pasos: mostrar u ocultar un equipo

Desmarca **Mostrar en la web** y el equipo desaparece de toda la web (listados, «Otras referencias», menú, buscador, portada y sitemap) sin borrarse del panel. Su ficha lleva a la página de su tipo. Vuelve a marcarla para mostrarlo.

Para varios a la vez, marca las filas en la lista y usa **Mostrar en la web** u **Ocultar de la web** en **Cambios en bloque**.

<!-- ayuda: marcas-maquinaria, tipos-maquinaria, categorias-maquinaria -->

## Marcas, tipos y categorías de maquinaria nueva

| Qué                     | Dónde y para qué                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Marcas (nuevas)**     | Su nombre, su tarjeta de la portada (color, logo y máquina recortada) y la casilla **Mostrar en la web**. Desmarcada, la marca, sus tipos y sus equipos desaparecen de toda la web |
| **Tipos de máquina**    | Un tipo de una marca: nombre, descripción, **Imagen de la tarjeta**, y la lista **Equipos del tipo**, donde arrastras los equipos para fijar el orden en que salen en la web       |
| **Categorías (nuevas)** | Agrupan tipos de varias marcas en una página general. Su orden se cambia arrastrando                                                                                               |

## Resultado esperado y cómo comprobarlo en la web

1. Pulsa **Ver en el sitio**.
2. Comprueba el nombre, la foto, la descripción, los datos destacados y los botones de ficha técnica.
3. Abre la página de su tipo en la web: el equipo está en su lista, en el orden que fijaste.

## Errores frecuentes

| Qué ves                                  | Por qué pasa                                             | Qué hacer                                     |
| ---------------------------------------- | -------------------------------------------------------- | --------------------------------------------- |
| No puedes elegir el **Tipo de equipo**   | Aún no elegiste la marca, o la marca no tiene ese tipo   | Elige primero la marca                        |
| «Solo caben 4 datos destacados…»         | Marcaste **Destacar** en más de 4 filas                  | Quita **Destacar** en las que sobran          |
| «Esta ficha no tiene fotos.»             | Falta la galería                                         | Sube al menos una foto                        |
| El equipo no sale en los filtros de peso | **Peso operativo (kg)** está vacío                       | Escríbelo                                     |
| El equipo no sale en la web              | **Mostrar en la web** desmarcado, o su marca está oculta | Revisa la casilla del equipo y la de su marca |
| El botón de ficha técnica no aparece     | No hay PDF en **Ficha técnica completa (PDF)**           | Súbelo                                        |

## Para saber más

- La ficha técnica de un equipo se escribe con datos oficiales; las cifras con su unidad.
- El orden de los equipos dentro de un tipo se cambia en el tipo, no en el equipo.
