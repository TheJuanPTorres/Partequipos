# Lubricantes: marcas, líneas y productos

<!-- Registro interno: verificado contra src/collections/MarcaLubricante.ts y CategoriaLubricante.ts, src/lib/panel/menu.ts (etiquetas «Marcas» y «Líneas y productos»). El campo «Diseño propio de Partequipos» de la marca está oculto desde 2026-11-18 y no se menciona. Probado en el preview: PENDIENTE. -->

Los lubricantes se organizan en **marcas** (por ejemplo ENI), cada una con sus **líneas** (auto liviano, auto pesado, engranajes, motos y scooter…), y cada línea con sus **productos**.

## Para qué sirve

Con esta guía añades un producto a una línea, cambias su foto o su ficha técnica y lo ocultas cuando deja de venderse.

## Antes de empezar

- La **marca** y la **línea** del producto tienen que existir. Si falta la línea, créala primero.
- Ten a mano: nombre y grado como los publica el fabricante, la foto del envase (de frente y con el fondo blanco o transparente) y el PDF de la ficha técnica. **No inventes especificaciones.**

## Pasos: añadir un producto a una línea

1. Entra a **Lubricantes › Líneas y productos** y abre la línea («Auto liviano», por ejemplo).
2. Baja hasta **Productos** y pulsa para añadir uno.
3. Escribe el **Nombre** («I-SINT») y, si lo hay, el **Grado o variante** («0W-20» o «DOT 4»).
4. Si quieres agrupar productos bajo un subtítulo, escribe el **Grupo** («Compresores»). Los productos seguidos con el mismo grupo salen bajo ese subtítulo.
5. Sube la **Foto del producto**: la del envase, de frente y con el fondo blanco o transparente.
6. Sube la **Ficha técnica (PDF)**: el PDF del fabricante. Sale como «Ficha técnica».
7. Escribe la **Descripción**, si quieres.
8. Arrastra las filas de productos para ordenarlos: es el orden en que salen en la página.
9. Pulsa **Guardar**.

Cada fila de producto te dice si está oculto y si le falta la foto o la ficha técnica.

![Ficha de una línea de lubricante con la lista de productos](capturas/panel-lubricantes-1.jpg)

## Pasos: ocultar un producto

1. En la fila del producto, desmarca **Mostrar en la web**.
2. Pulsa **Guardar**.

El producto desaparece de la página de su línea (y de sus grupos y fichas) sin borrarse del panel. Vuelve a marcarla para mostrarlo.

<!-- ayuda: categorias-lubricante -->

## Pasos: cambiar una línea

En **Líneas y productos**, cada línea tiene **Nombre**, **Orden** (su posición en la página de la marca y en el menú «Lubricantes»), **Entradilla**, **Descripción**, **Imagen** (su tarjeta en la página de la marca) e **Imagen de cabecera**. Si dejas la **Imagen de cabecera** vacía, la cabecera usa la **Imagen**, y sin ninguna, un fondo oscuro.

<!-- ayuda: marcas-lubricante -->

## La marca de lubricantes

En **Lubricantes › Marcas** se edita la marca:

- **Nombre**, **Entradilla** (resumen de una o dos líneas), **Descripción** y **Logo**.
- **País de origen**: pinta su bandera junto al nombre en el menú de Lubricantes.
- **Imagen de cabecera** y **Vídeo de la cabecera**. El vídeo no lleva sonido, pesa hasta 4 MB y se carga antes en **Fotos y archivos › Vídeos**, con su póster. En móvil y con ahorro de datos queda solo la imagen.
- **Destino**: **Su página en este sitio**, u **Otra web (sin página en este sitio)**. Con «Otra web», la marca no tiene página aquí y en el menú lleva a su **Enlace externo** en otra pestaña.
- **Líneas de la marca**: arrastra las filas para cambiar su orden.

## Resultado esperado y cómo comprobarlo en la web

1. Abre la línea con **Ver en el sitio**.
2. Comprueba que el producto está, con su foto, su nombre y su grado, en el grupo que elegiste.
3. Pulsa **Ficha técnica**: se abre el PDF.
4. En el menú de **Lubricantes** de la web, comprueba que la línea sale en su orden.

## Errores frecuentes

| Qué ves                            | Por qué pasa                                       | Qué hacer                                                 |
| ---------------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| El producto sale sin foto          | Falta la **Foto del producto**                     | Súbela                                                    |
| No sale el botón «Ficha técnica»   | Falta el PDF                                       | Súbelo en **Ficha técnica (PDF)**                         |
| El producto no sale en la página   | **Mostrar en la web** desmarcado                   | Márcalo                                                   |
| No puedes duplicar la línea        | Las categorías de lubricante no se pueden duplicar | Crea una nueva                                            |
| La marca da «página no encontrada» | Su **Destino** es «Otra web»                       | Cámbialo a «Su página en este sitio» si debe tener página |

## Para saber más

- Los grados, nombres y especificaciones se escriben tal como los publica el fabricante.
- La página general de lubricantes (`/lubricantes/`) tiene sus textos en **Ajustes del sitio › Textos de las páginas índice**.
