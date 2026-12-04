# Repuestos: marcas, tipos de equipo y categorías técnicas

<!-- Registro interno: verificado contra src/collections/Marca.ts, TipoEquipo.ts, CategoriaTecnica.ts y src/lib/panel/menu.ts. Probado en el preview: PENDIENTE. -->

Los repuestos se ordenan en tres niveles: **marca** → **tipo de equipo** → **modelo**. Además, hay **categorías técnicas** (filtros, motor, tren de rodaje…) que cruzan todas las marcas. Esta guía explica qué es cada una y cómo editarla.

## Para qué sirve

- Que un cliente llegue a su modelo desde la marca y el tipo.
- Que encuentre una pieza por su categoría técnica.
- Que cada página tenga la foto, el texto y el orden que quieres.

## Antes de empezar

- Para añadir un modelo, la marca y el tipo ya tienen que existir. Si falta alguno, créalo aquí primero y vuelve a «Repuestos: añadir un modelo».
- Un editor puede crear y editar; **no puede eliminar**.

<!-- REVISAR-MENU: las rutas «Repuestos › Marcas», «Tipos de equipo» y «Categorías técnicas» cambian con el menú nuevo (tandas 29 y 30). -->

## Marcas de repuestos

**Repuestos › Marcas** reúne las marcas de maquinaria para las que se venden repuestos.

1. Pulsa **Crear** (o abre una marca existente).
2. Escribe el **Nombre**. Se crea sola su **Dirección web**.
3. Escribe la **Descripción**: es la presentación bajo el título de la página de la marca, y sirve como descripción en Google si no hay otra.
4. Sube el **Logo**, con fondo transparente (PNG o WebP). Si el logo es blanco o muy claro, marca **Pintar el logo en oscuro (menú y cabecera)** para que se vea.
5. Si quieres una foto de obra detrás del título de la página, súbela en **Fondo del encabezado**.
6. **Tipos de equipo de la marca** es una lista que se ordena **arrastrando** las filas. Es el orden en que salen en la web. Un tipo nuevo entra al final.
7. Pulsa **Guardar**.

<!-- CAPTURA panel-marcas-1: ficha de una marca de repuestos de prueba. Zona: Nombre, Descripción, Logo y la lista «Tipos de equipo de la marca» con su asa, unos 900 × 520 px. Recuadros: 1 Logo, 2 «Pintar el logo en oscuro», 3 asa de arrastre de un tipo. -->

## Tipos de equipo

**Repuestos › Tipos de equipo** reúne los tipos de máquina de cada marca: «Excavadora de Caterpillar», «Cargador de Case»… Cada tipo pertenece a **una** marca, y por eso el mismo nombre puede aparecer en varias marcas; la lista los muestra como «Excavadora · Caterpillar».

1. Pulsa **Crear**. Escribe el **Nombre** y elige la **Marca**.
2. Escribe la **Descripción**: el texto bajo el título de la página del tipo.
3. Sube la **Imagen de la tarjeta**: la foto del tipo para la tarjeta de la página de la marca.
4. **Modelos del tipo** es una lista que se ordena **arrastrando**: es el orden en que salen los modelos en la web.
5. Pulsa **Guardar**.

Dos campos opcionales para casos especiales:

- **Series.** Solo si los modelos del tipo se reparten por serie del fabricante (por ejemplo, EX y ZAXIS). La página de la marca pinta una tarjeta por serie, y cada modelo elige su serie en su ficha.
- **Categorías en las páginas de sus modelos.** Las categorías de repuestos que se muestran en la página de cada modelo de este tipo.

El campo **Cuelga de** casi siempre se deja vacío: solo sirve para conservar una dirección web antigua. Cambiarlo cambia la dirección web (se crea la redirección).

## Categorías técnicas

**Repuestos › Categorías técnicas** son las familias de repuestos que se ven en el menú y en el índice de categorías: filtración, motor, tren de rodaje, lubricantes, etc.

1. Abre una categoría o pulsa **Crear**.
2. Escribe el **Nombre** y la **Descripción**.
3. Sube la **Imagen de la tarjeta**. Es la de su tarjeta en la portada, el menú, el índice de categorías técnicas y las páginas de tipo. También es la cabecera de su página si no tiene **Fondo del encabezado**.
4. Elige el **Icono**: el dibujo que acompaña a la categoría en la portada y en «Nuestras categorías de repuestos».
5. Para que salga en «Venta de repuestos» de la portada, marca **En la portada**. El orden se cambia arrastrando las filas de la lista.
6. Pulsa **Guardar**.

El campo **Cuelga de** es para una página dentro de otra categoría (por ejemplo, una marca de filtros dentro de «Filtración»). Sale bajo ella en el menú y en su página, y no en el índice.

<!-- CAPTURA panel-categorias-1: ficha de una categoría técnica de prueba. Zona: Nombre, Imagen de la tarjeta, Icono y «En la portada», unos 900 × 480 px. Recuadros: 1 Imagen de la tarjeta, 2 Icono, 3 «En la portada». -->

## Los textos de las páginas de repuestos

Los títulos y textos que comparten todas las páginas de repuestos (contacto, «¿Por qué elegirnos?»…) están en un solo sitio: **Textos de las páginas de repuestos**. Cambiarlos allí los cambia en todas.

## Resultado esperado y cómo comprobarlo en la web

1. Con la marca, el tipo o la categoría guardados, pulsa **Ver en el sitio**.
2. Comprueba el logo, el título, la descripción y las tarjetas.
3. En la página de la marca, comprueba que los tipos salen en el orden que arrastraste.

## Errores frecuentes

| Qué ves | Por qué pasa | Qué hacer |
| --- | --- | --- |
| El tipo no aparece al crear un modelo | El tipo es de otra marca | Elige la marca correcta, o crea el tipo en esa marca |
| El logo no se lee | Es blanco sobre fondo claro | Marca **Pintar el logo en oscuro (menú y cabecera)** |
| Un tipo nuevo sale el último | Entra al final de la lista | Arrástralo a su sitio |
| La categoría no sale en la portada | **En la portada** desmarcado | Márcalo |
| No puedes eliminar | Solo un administrador | Pídelo, o deja de mostrarlo si el campo existe |

## Para saber más

- Los cambios de una marca, un tipo o una categoría se ven en toda la web: menú, portada, páginas de modelo.
- Cada marca, tipo y categoría tiene su bloque **Buscadores y redes sociales**: mira «SEO básico».
