# Repuestos: añadir un modelo

<!-- Registro interno: probado el 2026-12-02, versión 7c117097, en el preview; las capturas se regeneran con npm run entregables:capturas. -->

Un **modelo** es una máquina concreta de una marca, por ejemplo «Excavadora Caterpillar 320D». Cada modelo tiene su propia página en la web, con su foto, su descripción y el formulario para cotizar repuestos.

## Para qué sirve

Cuando un cliente busca repuestos para su máquina, entra por la marca, elige el tipo de equipo y llega al modelo. Si tu modelo no existe en el panel, ese cliente no lo encuentra. Con esta guía lo creas, lo publicas y compruebas que se ve en la web.

## Antes de empezar

- Entra al panel con tu cuenta de editor (si no sabes cómo, mira «Primeros pasos: entrar»).
- La **marca** y el **tipo de equipo** del modelo tienen que existir ya. Los encuentras en el menú **Repuestos**, en **Marcas** y en **Tipos de equipo**. Si falta alguno, créalo primero.
- Ten a mano las fotos del modelo (JPEG, PNG o WebP) y su nombre completo.

## Pasos

1. En el menú de la izquierda, abre el grupo **Repuestos** y pulsa **Modelos**. Verás la lista de todos los modelos. Si no ves el menú, pulsa el botón de las tres rayas, arriba a la izquierda.

   ![Menú Repuestos y lista de Modelos](capturas/repuestos-modelo-01-lista.png)

2. Pulsa el botón **Crear**, junto al título «Modelos». Se abre el formulario vacío.

   ![Formulario vacío de un modelo nuevo](capturas/repuestos-modelo-02-formulario.png)

3. Escribe el **Nombre**: como quieres que salga en la página, por ejemplo «Excavadora Caterpillar 320D». El campo **Dirección web** (a la derecha) se rellena solo al guardar, a partir del nombre. No hace falta escribirlo.

4. Elige la **Marca** en el desplegable. Después elige el **Tipo de equipo**: cada tipo se muestra con su marca («Excavadora · Caterpillar»), así que no los confundes. Solo aparecen los tipos de esa marca. Si cambias la marca, vuelve a elegir el tipo.

5. Si lo tienes, escribe el **Código** («320D») y, solo si el tipo tiene series, la **Serie**.

6. Escribe la **Descripción**: el texto de presentación que sale junto a la foto.

7. En **Fotos**, pulsa para subir una o varias. Arrástralas para ordenarlas: **la primera es la que sale en la página y al compartir el enlace**.

   ![Formulario completo antes de guardar](capturas/repuestos-modelo-03-completo.png)

8. Pulsa **Guardar**, arriba a la derecha. El título pasa a mostrar el modelo guardado y aparece el enlace **Ver en el sitio**. El modelo ya está en la lista.

   ![Modelo guardado, con el enlace «Ver en el sitio»](capturas/repuestos-modelo-04-guardado.png)

## Resultado esperado y cómo comprobarlo en la web

1. Con el modelo abierto, pulsa **Ver en el sitio**. Se abre la página pública del modelo en otra pestaña.
2. Comprueba que ves el nombre, la foto y la descripción, y que el formulario de cotización aparece al final.

[[lado-a-lado: capturas/repuestos-modelo-05-web.png | capturas/repuestos-modelo-06-web-movil.png | Página pública de un modelo, en escritorio y en el móvil]]

> La página puede tardar unos segundos en actualizarse. Si no ves el cambio, recarga con Ctrl + F5.

## Errores frecuentes

| Qué ves                                                                                  | Por qué pasa                                                                      | Qué hacer                                                                   |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| No puedes elegir el **Tipo de equipo**                                                   | Aún no has elegido la marca, o la marca no tiene ese tipo                         | Elige primero la marca; si el tipo no existe, créalo en **Tipos de equipo** |
| «El tipo … es de otra marca. Elige un tipo de la marca seleccionada, o cambia la marca.» | El tipo elegido es de otra marca                                                  | Vuelve a elegir marca y tipo, en ese orden                                  |
| Guardas y la web no cambia                                                               | La página tarda unos segundos, o el modelo tiene **Mostrar en la web** desmarcado | Espera, recarga con Ctrl + F5 y revisa la casilla                           |
| Aviso amarillo «sin fotos»                                                               | El modelo se guardó sin ninguna foto                                              | Sube al menos una en **Fotos**                                              |

## Para saber más

- **Ocultar en vez de borrar:** desmarca **Mostrar en la web** y el modelo desaparece de toda la web, pero sigue en el panel y lo puedes volver a activar.
- **Imágenes:** formatos JPEG, PNG o WebP. Un archivo de más de 15 MB no se sube.
