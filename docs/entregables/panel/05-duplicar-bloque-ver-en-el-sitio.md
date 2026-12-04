# Duplicar, cambios en bloque y «Ver en el sitio»

<!-- Registro interno: verificado contra src/lib/fields/duplicar.ts, src/lib/panel/accionesEnBloque.ts, src/components/admin/listados/AccionesEnBloque.tsx y src/lib/panel/verEnElSitio.ts. Probado en el preview: PENDIENTE. -->

Tres atajos que ahorran mucho trabajo: **duplicar** una ficha parecida, **cambiar varias fichas a la vez** y **abrir la página pública** con un clic.

## Para qué sirve

- Duplicar: una máquina nueva casi igual a otra se crea en un minuto.
- Cambios en bloque: ocultar diez fichas, o marcar tres máquinas como vendidas, sin abrirlas una a una.
- **Ver en el sitio**: comprobar cómo se ve algo en la web sin buscarlo a mano.

## Antes de empezar

Los tres atajos respetan tu rol. Un editor puede usarlos, pero **no puede eliminar** nada: eso es solo de los administradores.

## Duplicar una ficha

1. Abre la ficha que quieres copiar.
2. Pulsa **Duplicar**, en el menú de acciones de la ficha.
3. Se crea la copia y se abre. Fíjate en tres cosas que el panel hace por ti:
   - El nombre termina en **«(copia)»**.
   - La **Dirección web** es la del original con «-copia» (y «-copia-2», «-copia-3»… si ya existe).
   - **La copia nace oculta**: en las fichas con **Mostrar en la web**, sale desmarcada. En artículos y páginas, nace como **borrador**. Así nada de la copia sale en la web hasta que tú lo decidas.
4. Cambia el nombre, la dirección web si quieres, las fotos y lo demás. Cuando esté lista, marca **Mostrar en la web** (o pulsa **Publicar**).

![Menú de acciones de una ficha de modelo con «Duplicar»](capturas/panel-duplicar-1.jpg)

Las categorías de lubricante no se pueden duplicar.

## Cambiar varias fichas a la vez

Funciona en las listas de **máquinas nuevas**, **máquinas usadas** y **modelos de repuestos**.

1. En la lista, marca la casilla de cada fila que quieras cambiar (o la de la cabecera, para todas las de la página; también puedes elegir todas las de la lista).
2. Encima de la tabla aparece la barra **Cambios en bloque**: «3 seleccionadas:» y los botones.
3. Pulsa el que quieras:

| Botón                 | Qué hace                                               | Dónde está                        |
| --------------------- | ------------------------------------------------------ | --------------------------------- |
| **Mostrar en la web** | Marca «Mostrar en la web» en todas las elegidas        | Máquinas nuevas, usadas y modelos |
| **Ocultar de la web** | Lo desmarca: desaparecen de la web, siguen en el panel | Máquinas nuevas, usadas y modelos |
| **Marcar vendida**    | Desmarca «Disponible»                                  | Solo máquinas usadas              |
| **Marcar disponible** | Marca «Disponible»                                     | Solo máquinas usadas              |

4. El panel pregunta, con el número de fichas: por ejemplo «¿Ocultar 3 fichas de la web? Siguen en el panel.» Pulsa **Sí, hacerlo** (o **Cancelar**).
5. Al terminar avisa, por ejemplo «3 fichas ocultas: ya no salen en la web.» y recarga la lista.

En artículos y páginas, los botones **Publicar** y **Despublicar** de la barra de la lista hacen lo mismo para varios a la vez.

![Lista de Máquinas usadas con tres filas marcadas y la barra «Cambios en bloque» visible](capturas/panel-bloque-1.jpg)

## «Ver en el sitio»

1. Con la ficha abierta (y guardada), pulsa **Ver en el sitio**, arriba.
2. Se abre en otra pestaña la página pública de esa ficha. En un preview abre la del propio preview; en la web publicada, la publicada.
3. No sale el botón si la ficha aún no está guardada o no tiene página propia.

En un modelo, la ficha muestra además un resumen **Así se ve hoy en la web**, con un enlace **Ver en la web** que hace lo mismo.

## Resultado esperado y cómo comprobarlo en la web

- Una copia duplicada aparece en la lista con «(copia)» y estado **Oculta**. En la web no está.
- Tras **Ocultar de la web** en bloque, abre una de esas direcciones en la web: ya no muestra la ficha.

## Errores frecuentes

| Qué ves                                           | Por qué pasa                                                     | Qué hacer                                                     |
| ------------------------------------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| La barra «Cambios en bloque» no sale              | Esa lista no tiene cambios en bloque, o no marcaste ninguna fila | Marca filas. Solo existe en máquinas nuevas, usadas y modelos |
| «No se pudo hacer el cambio. Inténtalo de nuevo.» | Falló la conexión                                                | Repite. Si sigue, avisa al equipo técnico                     |
| Duplicaste y la copia no se ve en la web          | Nace oculta, a propósito                                         | Marca **Mostrar en la web** (o **Publicar**)                  |
| No sale **Ver en el sitio**                       | La ficha no está guardada, o no tiene página propia              | Guarda primero                                                |
| «N no se pudieron cambiar»                        | Alguna ficha de la selección falló al guardar                    | Ábrela y mira el error                                        |

## Para saber más

- **Ocultar en vez de eliminar.** Mira esa explicación: ocultar es reversible, eliminar no.
- Cada ficha cambiada en bloque pasa por las mismas comprobaciones que si la guardaras tú.
