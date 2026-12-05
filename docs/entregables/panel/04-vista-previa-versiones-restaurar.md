# Vista previa, versiones y restaurar

<!-- Registro interno: verificado contra src/lib/vistaPrevia/enVivo.ts (colecciones y tamaños), src/lib/borradores.ts (25 y 10 versiones) y las traducciones de Payload. Probado en el preview: PENDIENTE; comprobar el nombre exacto del botón de vista previa en pantalla. -->

Antes de publicar puedes **ver cómo quedará**, y después de publicar puedes **volver atrás** si te equivocaste. Esta guía cubre las dos cosas.

## Para qué sirve

- La **vista previa** te enseña la página con tus cambios, en tamaño de móvil o de escritorio, sin salir del panel.
- Las **versiones** guardan cada cambio importante. Si algo sale mal, restauras la anterior.

## Antes de empezar

- La vista previa existe en **máquinas usadas**, **máquinas nuevas**, **modelos de repuestos** y **páginas**. Un registro que aún no has guardado no tiene vista previa: guárdalo primero.
- El historial de versiones existe en esas mismas fichas y en los **artículos del blog**. En las demás listas no hay historial: si cambias un texto, el anterior no se guarda. Si es largo o delicado, cópialo antes.

## Ver la vista previa

1. Abre la ficha (por ejemplo, un modelo).
2. Pulsa el botón de vista previa, arriba, junto a las demás pestañas de la ficha.
3. Se abre la página con tus cambios, a un lado del formulario. Cambia entre **Móvil** y **Escritorio** (en las páginas, también **Tablet**) para ver los tres tamaños.
4. Sigue editando: la vista se actualiza con lo que escribes.

![Ficha de un modelo con la vista previa abierta](capturas/panel-vista-previa-1.jpg)

> **«Vista previa» no es «Ver en el sitio».** La vista previa te enseña la ficha con lo que estás escribiendo. **Ver en el sitio** abre en otra pestaña la página pública real, con lo que ya está guardado (en artículos y páginas con borrador, enseña el borrador a quien tiene sesión).

## Ver las versiones

1. Abre la ficha y pulsa la pestaña **Versiones**.
2. Verás una lista con la **fecha** de cada versión y **quién** la guardó. La más reciente va primero.
3. Para ver qué cambió, elige una versión y usa **Comparar versión con:** para ponerla junto a otra, campo por campo.

El panel guarda las **25 últimas** versiones de artículos y páginas y las **10 últimas** de cada ficha de producto. Al llegar al límite, las más antiguas se borran solas.

![Pestaña Versiones de un modelo](capturas/panel-versiones-1.jpg)

## Restaurar una versión

1. En la pestaña **Versiones**, abre la versión a la que quieres volver.
2. Pulsa **Restaurar esta versión**.
3. El panel te pregunta si quieres continuar: «Está a punto de restaurar este documento… al estado en el que se encontraba el …». Confirma.
4. Aparece «Restaurado con éxito.» La ficha vuelve a lo que decía entonces.

Restaurar **no borra** lo que había: se crea una versión nueva. Si te arrepientes, restauras la anterior.

## Resultado esperado y cómo comprobarlo en la web

- Tras restaurar, pulsa **Ver en el sitio** y comprueba que la página pública muestra el texto o la foto de la versión que elegiste.
- En una ficha sin borrador, el cambio se ve en cuanto alguien recarga la web. En un artículo o una página, mira también si estaba publicado o en borrador.

## Errores frecuentes

| Qué ves                               | Por qué pasa                                                      | Qué hacer                                             |
| ------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- |
| No hay botón de vista previa          | La ficha aún no se ha guardado, o esa lista no tiene vista previa | Guarda primero. En artículos, usa **Ver en el sitio** |
| La pestaña Versiones está vacía       | La ficha es nueva o es de una lista sin historial                 | Es lo esperado                                        |
| No encuentras una versión muy antigua | Solo se guardan las últimas 25 (o 10)                             | Si era importante, vuelve a escribirla                |
| Restauraste y la web no cambia        | La página tarda unos segundos en actualizarse                     | Recarga con Ctrl + F5                                 |

## Para saber más

- Con borradores (artículos y páginas), «Publicar» crea una versión. Mira «Borrador, publicar y programar».
- Las versiones las ven solo las personas con sesión en el panel.
