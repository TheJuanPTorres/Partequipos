<!-- ayuda: modelos-repuesto -->

# Repuestos: editar, ocultar y mostrar un modelo

<!-- Registro interno: verificado contra src/collections/ModeloRepuesto.ts, src/lib/fields/mostrarEnWeb.ts, duplicar.ts, src/lib/panel/accionesEnBloque.ts, src/lib/tienda/enlaceTienda.ts y src/collections/hooks/marcaDelTipo.ts. Complementa «Repuestos: añadir un modelo». Probado en el preview: PENDIENTE. -->

Esta guía sigue a «Repuestos: añadir un modelo». Explica cómo cambiar un modelo que ya existe, cómo ocultarlo o mostrarlo y cómo hacer varios a la vez.

## Para qué sirve

Los modelos cambian: se corrige un nombre, se mejora una foto, se retira uno que ya no se atiende. Con esta guía lo haces sin riesgo y sin perder nada.

## Antes de empezar

- Entra a **Repuestos › Modelos** y encuentra el modelo (mira «Buscar, filtrar y ordenar»; el buscador de modelos mira el **Nombre** y el **Código**).
- Recuerda que un editor **no puede eliminar**. Si quieres que un modelo deje de verse, **ocúltalo**.

## Pasos: editar un modelo

1. Abre el modelo pulsando su nombre en la lista. Arriba verás **Así se ve hoy en la web**: su estado (**Publicada** u **Oculta**), cuándo y quién lo modificó por última vez, y **Ficha completa al … %** con lo que falta.
2. Cambia lo que necesites. Los campos son los mismos que al crearlo:

| Campo                          | Qué es                                                                                                                                  |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Nombre**                     | Como sale en la página del modelo                                                                                                       |
| **Marca** y **Tipo de equipo** | Tiene que ser el tipo de esa marca. Si cambias la marca, vuelve a elegir el tipo                                                        |
| **Enlace en la tienda**        | Opcional. Una dirección completa que empiece por `https://`. Si la dejas vacía, el botón de tienda del modelo lleva a la tienda general |
| **Código**                     | El del modelo, por ejemplo «320D»                                                                                                       |
| **Serie**                      | Solo si su tipo de equipo tiene series                                                                                                  |
| **Descripción**                | El texto de presentación junto a la foto                                                                                                |
| **Fotos** (pestaña **Fotos**)  | Arrastra para ordenar: la primera es la que sale en la página y al compartir                                                            |

3. Pulsa **Guardar**.

![Parte alta de la ficha de un modelo](capturas/panel-modelo-1.jpg)

**La dirección web no se cambia.** El campo **Dirección web** se crea solo a partir del nombre y, una vez guardado, ya no se puede cambiar, porque Google ya conoce esa dirección. Si tiene una errata, pide a un administrador el permiso **Puede cambiar direcciones web ya publicadas**: la dirección antigua seguirá llevando a la nueva. Mira «Direcciones web».

## Pasos: ocultar un modelo

1. Abre el modelo.
2. Desmarca **Mostrar en la web**, en la barra lateral.
3. Pulsa **Guardar**. La insignia pasa a **Oculta**.

El modelo desaparece de toda la web (listados del tipo y de la marca, buscador y sitemap) sin borrarse del panel, y su página lleva a la de su tipo. Para mostrarlo otra vez, vuelve a marcar la casilla. En la lista, **Mostrar en la web** también es un interruptor directo.

## Pasos: ocultar o mostrar varios a la vez

1. En **Repuestos › Modelos**, marca las filas.
2. En la barra **Cambios en bloque**, pulsa **Ocultar de la web** o **Mostrar en la web**.
3. Confirma con **Sí, hacerlo**.

## Pasos: hacer una copia de un modelo

Pulsa **Duplicar** en la ficha. La copia se llama «… (copia)», tiene una dirección web propia y **nace oculta**. Cámbiale lo que haga falta y marca **Mostrar en la web** cuando esté lista. Mira «Duplicar y acciones en bloque».

## Resultado esperado y cómo comprobarlo en la web

- Un modelo **editado**: pulsa **Ver en el sitio** y comprueba el cambio. Puede tardar unos segundos; recarga con Ctrl + F5.
- Un modelo **oculto**: abre su dirección en la web. Ya no muestra el modelo, sino la página de su tipo.
- Un modelo **mostrado**: vuelve a salir en la lista de su tipo.

## Errores frecuentes

| Qué ves                                                                                  | Por qué pasa                            | Qué hacer                                    |
| ---------------------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------- |
| «El tipo … es de otra marca. Elige un tipo de la marca seleccionada, o cambia la marca.» | Cambiaste la marca y el tipo es de otra | Vuelve a elegir marca y tipo, en ese orden   |
| «Escribe la dirección completa, empezando por https://…»                                 | El **Enlace en la tienda** no es válido | Escríbela completa, empezando por `https://` |
| No puedes cambiar la **Dirección web**                                                   | Ya está publicada                       | Pide el permiso a un administrador           |
| El modelo no sale en la web                                                              | **Mostrar en la web** desmarcado        | Márcalo                                      |
| «Esta ficha no tiene fotos.»                                                             | Falta la galería                        | Sube al menos una foto                       |

## Para saber más

- Cada guardado deja una versión. Si te equivocas, mira «Vista previa, versiones y restaurar».
- El orden de los modelos dentro de su tipo se cambia en la ficha del **tipo de equipo**, en **Modelos del tipo**, arrastrando.
