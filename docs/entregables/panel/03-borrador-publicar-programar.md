# Borrador, publicar y programar

<!-- Registro interno: verificado contra src/lib/borradores.ts, src/lib/publicacionProgramada.ts, src/collections/hooks (duplicar) y docs/guia-editor.md. VERIFICAR antes de entregar: que el cron de Vercel que ejecuta lo programado esté activo (en el repo no hay vercel.json con el cron). Probado en el preview: PENDIENTE. -->

Hay dos formas de trabajar en el panel, según lo que edites: con **borradores** (artículos y páginas) o **sin borradores** (fichas de producto y casi todo lo demás). Saber en cuál estás evita publicar algo a medias.

## Para qué sirve

Con esta guía sabes cuándo un cambio ya está en la web y cuándo todavía no, y cómo preparar un texto largo con calma, sin que se vea hasta que esté listo.

## Antes de empezar

Una regla sencilla:

| Qué editas                                                 | Qué pasa al guardar                                                     |
| ---------------------------------------------------------- | ----------------------------------------------------------------------- |
| **Artículos del blog** y **Páginas**                       | Puedes **Guardar borrador** (no se ve en la web) o **Publicar** (se ve) |
| Máquinas, modelos, marcas, categorías, sedes, testimonios… | **Guardar** publica: en cuanto alguien recarga la web, lo ve            |

En las fichas de producto no hay borrador. Si quieres que algo no se vea mientras lo preparas, desmarca **Mostrar en la web** (mira «Ocultar en vez de borrar»).

## Guardar un borrador (artículos y páginas)

1. Abre el artículo o la página y haz tus cambios.
2. Pulsa **Guardar borrador**. Aparece el aviso «Borrador guardado con éxito.»
3. La web sigue mostrando la versión publicada. El borrador solo lo ves tú, con tu sesión.
4. Puedes volver cuando quieras: el borrador no se guarda solo, así que pulsa **Guardar borrador** antes de salir.

![Ficha de un artículo con la barra de acciones arriba a la derecha](capturas/panel-borrador-1.jpg)

## Publicar

1. Con el artículo o la página abierta, pulsa **Publicar** (si ya estaba publicado, el botón se llama **Publicar cambios**).
2. La web se actualiza. Si no lo ves enseguida, recarga con Ctrl + F5.
3. La columna **Estado** de la lista muestra **Borrador** o **Publicado**.

Para retirar algo de la web sin borrarlo, pulsa **Despublicar**. Para publicar o despublicar varios a la vez, márcalos en la lista y usa **Publicar** o **Despublicar** de la barra que aparece.

## Programar una publicación

1. Guarda antes el borrador con lo que quieres publicar: se publica **lo último guardado**.
2. Junto a **Publicar**, abre la flecha y pulsa **Programar publicación**.
3. Elige **día y hora** (reloj de 24 horas, de 5 en 5 minutos) y si quieres **publicar** o **despublicar**.
4. Confirma. Aparece «Programado con éxito.»
5. En el mismo cuadro, la lista **Próximos eventos** enseña lo programado y deja quitarlo.

<!-- REVISAR-CRON: hoy no hay ejecución automática de lo programado en main (#632, a la espera de la decisión de JP). Cuando se decida, ajustar este párrafo y la fila de errores. -->

Puedes dejar programada una publicación, pero **no cuentes con que salga sola a la hora elegida**: si es importante, publícala tú a mano a esa hora. El equipo técnico te avisará cuando la publicación automática esté en marcha.

![Desplegable junto a «Publicar» con «Programar publicación» y el cuadro con la fecha y la hora](capturas/panel-borrador-2.jpg)

## Resultado esperado y cómo comprobarlo en la web

- Un **borrador** no cambia la web. Compruébalo abriendo la página pública en otra ventana: sigue igual.
- Tras **Publicar**, abre la página pública y comprueba el cambio. La puedes abrir con **Ver en el sitio**.

## Errores frecuentes

| Qué ves                                           | Por qué pasa                                                     | Qué hacer                                           |
| ------------------------------------------------- | ---------------------------------------------------------------- | --------------------------------------------------- |
| Publicaste y la web no cambia                     | La página tarda unos segundos en actualizarse                    | Espera y recarga con Ctrl + F5                      |
| Guardaste un borrador y alguien no lo ve          | Solo quien tiene sesión en el panel lo ve                        | Es lo esperado: publícalo cuando esté listo         |
| Lo programado no salió a la hora                  | La publicación automática de lo programado aún no está en marcha | Publícalo a mano y avisa al equipo técnico          |
| Programaste y lo que salió no era lo último       | Se publica lo último **guardado**                                | Guarda el borrador antes de programar               |
| Publicaste algo a medias en una ficha de producto | Las fichas no tienen borrador: **Guardar** publica               | Desmarca **Mostrar en la web** hasta que esté lista |

## Para saber más

- Al **duplicar** un artículo o una página, la copia nace como **borrador**. Las fichas de producto duplicadas nacen **ocultas**. Mira «Duplicar y acciones en bloque».
- Cada publicación deja una versión a la que puedes volver: mira «Vista previa, versiones y restaurar».
