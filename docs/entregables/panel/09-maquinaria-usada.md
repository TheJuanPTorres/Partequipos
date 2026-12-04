# Maquinaria usada: publicar una máquina y marcarla vendida

<!-- Registro interno: verificado contra src/collections/EquipoUsado.ts, src/lib/panel/fichaUsada.ts, src/components/admin/aviso/AvisoNoDisponible.tsx y AvisoSinFotos.tsx, src/lib/panel/accionesEnBloque.ts, CategoriaUsada.ts y MarcaUsada.ts. Probado en el preview: PENDIENTE. -->

Una **máquina usada** es una unidad concreta que Partequipos vende: «Excavadora Hitachi ZX200-3 2016». Cada unidad tiene su propia página, aparece en la lista de su categoría y en la de su marca, y se puede filtrar por año, horas y peso.

## Para qué sirve

Con esta guía publicas una unidad nueva en el inventario, la cambias cuando cambia algo y la retiras de la web cuando se vende.

## Antes de empezar

- La **categoría** de la unidad tiene que existir. Las categorías están en **Maquinaria › Categorías (usadas)**. Si falta, créala primero.
- Ten a mano las **fotos** (JPEG, PNG o WebP). Tres o más es lo ideal.
- Datos de la máquina: marca, modelo, año, horas, ubicación y, si lo tienes, peso y potencia.

<!-- ayuda: equipos-usados -->

## Pasos: publicar una unidad

1. Entra a **Maquinaria › Máquinas usadas** y pulsa **Crear**. También sirve **Publicar una máquina usada** en **Lo más habitual** de la portada del panel.
2. Escribe el **Nombre**: tipo, marca, modelo y año, como saldrá en el título de la ficha. Ejemplo: «Excavadora Hitachi ZX200-3 2016». Si el nombre empieza por «test» o «prueba», el panel avisa, por si es un registro de prueba.
3. Elige la **Categoría** (obligatoria). Determina en qué listado aparece la unidad.
4. Elige la **Marca**. Si no está en la lista, créala ahí mismo: tendrá su propia página en la web.
5. Escribe el **Modelo**, como lo escribe el fabricante, con guiones y mayúsculas («ZX200-3»). Debajo salen sugerencias de los que ya usan otras unidades de esa marca.
6. Escribe el **Año** (de fabricación, no de publicación) con cuatro cifras, entre 1950 y el año que viene.
7. Escribe el **Horómetro (horas)**: las horas de trabajo, sin puntos ni letras («8450»). Es el dato que más comparan los compradores.
8. Escribe la **Ubicación**: la ciudad donde está la máquina.
9. Si los tienes, rellena **Peso operativo (t)**, **Potencia (hp)** y **Motor**.
10. Escribe la **Descripción**.
11. En la pestaña **Fotos**, sube las fotos de la máquina. Arrástralas para ordenarlas: **la primera es la portada**, la de la tarjeta del listado y la de arriba de la ficha.
12. Si tienes la ficha técnica, súbela en **Ficha técnica (PDF)** (máximo 30 MB). Sin documento, el botón no aparece.
13. Pulsa **Guardar**.

![Ficha de una máquina usada, pestaña Contenido](capturas/panel-usada-1.jpg)

![La parte alta de la ficha con «Así se ve hoy en la web» y el porcentaje de ficha completa](capturas/panel-usada-2.jpg)

### Aditamentos

Si la categoría es **Aditamentos**, aparecen dos campos más: **Serial** y **Descripción corta** (hasta unos pocos renglones; sale en la tarjeta del listado). Los dos son opcionales.

### La «Fecha de publicación»

Ordena los listados: primero la más reciente. Por defecto es la de hoy y la puedes cambiar.

## Pasos: marcar una unidad como vendida

1. Entra a **Maquinaria › Máquinas usadas**, o pulsa **Marcar una usada como vendida** en **Lo más habitual**.
2. Abre la unidad y **desmarca Disponible**. Aparece el aviso «Este equipo no sale en el sitio.»
3. Pulsa **Guardar**. La unidad pasa a **Vendida** en la columna **Estado**.

Para varias a la vez, marca las filas en la lista y pulsa **Marcar vendida** en la barra de **Cambios en bloque**. Para deshacerlo, **Marcar disponible**.

**No elimines una unidad vendida.** Al desmarcar **Disponible** se conserva el historial y se puede deshacer.

## Pasos: ocultar una unidad sin que se haya vendido

Desmarca **Mostrar en la web**. La unidad desaparece de toda la web (listados, portada, menú, buscador y sitemap) sin borrarse del panel. La insignia pasa a **Oculta**. Vuelve a marcarla para mostrarla otra vez.

## Resultado esperado y cómo comprobarlo en la web

1. Con la unidad guardada, pulsa **Ver en el sitio**.
2. Comprueba que ves el nombre, la foto principal, el año, las horas y la ubicación.
3. Abre la página de su categoría en la web y busca la unidad: está en su lista, con su tarjeta.
4. Si la marcaste como vendida, comprueba que ya no sale en su categoría.

<!-- ayuda: marcas-usada, categorias-usada -->

## Marcas y categorías de usadas

- **Marcas (usadas).** Se crean solas al guardar una unidad con una marca nueva. Cada una tiene su página con sus unidades. Allí puedes subir un **Logo**, que sale en la tarjeta de la marca del índice de maquinaria usada.
- **Categorías (usadas).** Cada una tiene **Nombre**, **Descripción** e **Imagen de la tarjeta**. La casilla **Agrupar en «Otros»** la mete dentro de «Otros» en el menú y el índice. **Mostrar en la web** la oculta, con todas sus unidades.

## Errores frecuentes

| Qué ves                                                            | Por qué pasa                                      | Qué hacer                               |
| ------------------------------------------------------------------ | ------------------------------------------------- | --------------------------------------- |
| «Escribe el año con cuatro cifras, entre 1950 y …»                 | El año no es válido                               | Escribe cuatro cifras, por ejemplo 2016 |
| «Escribe las horas como un número sin puntos ni letras. Ej. 8450.» | El horómetro lleva puntos o letras                | Escribe solo el número                  |
| «Esta ficha no tiene fotos.»                                       | Falta la galería                                  | Sube al menos una foto                  |
| La unidad no sale en la web                                        | **Disponible** o **Mostrar en la web** desmarcado | Revisa las dos casillas                 |
| La unidad aparece sin foto en la tarjeta                           | La primera foto de la galería es la portada       | Reordena arrastrando                    |
| Tarda en verse el cambio                                           | La página tarda unos segundos                     | Recarga con Ctrl + F5                   |

## Para saber más

- Un cambio en una unidad pasa por las mismas comprobaciones que si lo guardaras una a una, aunque lo hagas en bloque.
- Mira «Ocultar en vez de eliminar» y «Direcciones web».
