# Maquinaria usada

<!-- Registro interno: leído de src/app/(site)/maquinaria-pesada/maquinaria-pesada-usada, src/lib/usados/filtros.ts, EstadoVacioUsados.tsx y el sitio publicado el 2026-12-03. -->

La maquinaria usada se organiza por **categoría** y por **marca**, y cada unidad tiene su propia página. Se llega desde **Maquinaria Pesada → Maquinaria pesada usada**.

## La página principal

`/maquinaria-pesada/maquinaria-pesada-usada/` muestra una tarjeta por categoría: **Excavadora**, **Aditamentos** y **Otros**. La categoría **Otros** (`…/maquinaria-pesada-usada/otros/`) reúne el resto de tipos: Bulldozer, Retrocargadora, Cargador Frontal, Minicargador, Motoniveladora…

[[lado-a-lado: capturas/nav-06-1-escritorio.jpg | capturas/nav-06-1-movil.jpg | Maquinaria pesada usada: las categorías, en escritorio y en el móvil]]

## Una categoría: el listado de unidades

Al entrar a **Excavadora** ves todas las unidades disponibles, con foto, nombre (por ejemplo «Excavadora Hitachi LANDCROS ZX120-5B 2017»), año y horas de uso. Desde aquí puedes:

1. **Filtrar** por marca, año, horas de uso y peso. Los filtros están en un panel junto al listado.
2. **Ordenar** por: **Más recientes**, **Año más reciente**, **Menos horas de uso**, **Menor peso** y **Mayor peso**.
3. **Cambiar la vista** entre lista y rejilla.
4. **Pasar de página**: las unidades se reparten en varias páginas.
5. **Cotizar** una unidad sin salir del listado: el botón **Cotizar** de la tarjeta abre una ventana con el formulario y la máquina ya escrita.

Cuando eliges un filtro, la dirección cambia (por ejemplo `?orden=anio`). Puedes copiar esa dirección para enviar a un cliente el listado ya filtrado.

[[lado-a-lado: capturas/nav-06-2-escritorio.jpg | capturas/nav-06-2-movil.jpg | El listado de excavadoras usadas, con filtros y orden]]

## Una marca de usada

Las marcas de usada tienen su propia página, con el mismo listado y filtros, en `…/maquinaria-pesada-usada/marcas/<marca>/`.

## La ficha de una unidad

Cada unidad tiene su página. Muestra:

1. El título con el año, la foto o galería y la descripción.
2. Los datos de la máquina (año, horas, peso y otros).
3. Los botones **Cotizar este equipo**, **Habla con un experto**, **Imprimir ficha** y, si lo tiene, la ficha técnica en PDF. También ves el teléfono bajo «O llámanos».
4. **¿Te interesa esta unidad?** y el formulario de cotización.
5. **Otras unidades de esta categoría**.

[[lado-a-lado: capturas/nav-06-3-escritorio.jpg | capturas/nav-06-3-movil.jpg | La ficha de una unidad usada, en escritorio y en el móvil]]

## Una categoría sin unidades

Si una categoría se queda sin unidades, la página no desaparece: en el menú y en las pestañas lleva la nota «Sin unidades por ahora». Al entrar, el cliente ve un aviso con alternativas (la misma categoría en maquinaria nueva u otras categorías con unidades) y la opción **Avísame cuando llegue una**, que abre un formulario para dejar sus datos. Estas páginas no aparecen en buscadores.

## Qué debes recordar

- Cada unidad tiene su página y su propio formulario.
- Los filtros y el orden quedan en la dirección: se pueden compartir.
- Una categoría vacía sigue visible, con alternativas.
