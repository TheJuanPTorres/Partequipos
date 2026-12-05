# Fotos y archivos: subir, ver y saber dónde se usan

<!-- Registro interno: verificado contra src/collections/Media.ts, Documento.ts, Video.ts, src/components/admin/archivos/ (botones «Vista previa» y «Copiar dirección»; ventana con «Abrir en otra pestaña», «Abrir su ficha en el panel» y «Dónde se usa»). Probado en el preview: PENDIENTE. -->

Todo lo que subes al panel vive en **Fotos y archivos**: **Imágenes**, **Documentos** (PDF) y **Vídeos**. Los administradores tienen además **Animaciones** y **Fuentes**.

## Para qué sirve

Con esta guía subes un archivo una sola vez para usarlo donde quieras, lo miras sin salir de la lista y compruebas en qué fichas está antes de cambiarlo.

## Antes de empezar

- Formatos y tamaños: mira «Imágenes: formatos y tamaños». En resumen, imágenes JPEG, PNG o WebP; documentos en PDF; vídeos MP4 o WebM.
- Ten pensado el **texto alternativo** de cada imagen: describe lo que se ve.

<!-- ayuda: media -->

## Pasos: subir una imagen

1. Entra a **Fotos y archivos › Imágenes** y pulsa **Crear**.
2. Arrastra la foto o elígela en tu equipo.
3. Escribe el **Texto alternativo**, como se lo contarías a alguien por teléfono: «Excavadora Hitachi LANDCROS ZX200 trabajando en una obra». Ni «foto1», ni «imagen», ni el nombre del fichero.
4. Pulsa **Guardar**.

Al subirla, la web la reduce sola a 3840 px de ancho como mucho y la guarda en WebP.

![Formulario de una imagen nueva con el campo «Texto alternativo» lleno](capturas/panel-archivos-1.jpg)

<!-- ayuda: videos, documentos, animaciones, fuentes -->

## Pasos: subir un PDF o un vídeo

- **Documentos:** pulsa **Crear**, sube el PDF y escribe el **Nombre del documento** (para el panel, por ejemplo «Ficha técnica Hitachi LANDCROS ZX130-7H»). Si quieres que se hojee como libro, necesita sus **Páginas como imágenes**: las prepara el equipo técnico al importar el PDF.
- **Vídeos:** pulsa **Crear**, sube el vídeo, escribe **Qué muestra el vídeo** (para quien no lo ve) y elige la **Imagen de póster**: lo que se ve antes de cargar, con «reducir movimiento» activado, al pausar y si el vídeo no se puede reproducir. Si el vídeo es solo decoración, marca **Es decorativo (no aporta información)**.

## Pasos: ver un archivo sin abrirlo

En cada fila de la lista hay dos botones en la columna de acciones:

1. **Vista previa**: abre una ventana con la imagen, el PDF (si tiene sus páginas, lo puedes hojear), el vídeo o la fuente, con sus datos: texto alternativo, medidas, peso y formato.
2. **Copiar dirección**: copia el enlace del archivo; dice «Copiada» cuando lo ha hecho.

Dentro de la ventana de vista previa:

- **Abrir en otra pestaña** abre el archivo.
- **Abrir su ficha en el panel** abre su formulario.
- **Dónde se usa** lista las fichas que lo usan (con su lista y enlace). Si no lo usa ninguna, dice «No se usa en ninguna ficha». Si hay muchas, muestra las primeras y avisa de que hay más.

> Antes de sustituir o eliminar un archivo, abre su vista previa y mira **Dónde se usa**. Sustituir el archivo de un registro lo cambia en todos esos sitios; eliminarlo lo quita de todos ellos.

## Pasos: sustituir una imagen

1. Abre la imagen y mira **Dónde se usa**.
2. Sube la nueva con **Crear** y, en cada ficha de la lista, elige la nueva imagen.
3. Ya no necesitas la antigua, pero **no puedes eliminarla** si eres editor: pide a un administrador que lo haga cuando nada la use.

## Eliminar un archivo (solo administradores)

Antes de eliminar, abre la vista previa del archivo y mira **Dónde se usa**. Si lo eliminas estando en uso, el panel te avisa en lugar de borrarlo directamente:

1. Pulsa **Eliminar** en la ficha del archivo, en la lista (con uno o varios marcados) o en el cajón **Editar** de un campo.
2. Si el archivo se usa en algún sitio, sale un aviso: **«Se usa en N sitios»** («Se usan en…» si son varios archivos). Explica que el archivo se quitará de todos esos sitios, que los campos quedarán vacíos y que el sitio no lo mostrará.
3. Debajo está la lista de sitios, cada uno con su colección y un enlace a su ficha (se abre en otra pestaña). Si son muchos, se muestran los primeros y se avisa.
4. Elige **Cancelar** (o pulsa **Esc** o fuera del aviso) para no eliminar nada, o **Quitar de todos y eliminar** para continuar.
5. Si el archivo no se usa en ningún sitio, se elimina con la confirmación normal del panel.

Al confirmar, el archivo se elimina, los campos que lo tenían quedan vacíos, desaparece de las galerías y listas, y también se quita de dentro de los textos (imágenes y «Documento en visor»). En la web, ese hueco no se pinta. **No se puede deshacer: no hay papelera.**

## Al elegir un archivo en una ficha

Cuando un campo te pide una imagen, puedes **subir una nueva** o **elegir una existente**. La lista de elegir existente también tiene los botones **Vista previa** y **Copiar dirección**.

## Resultado esperado y cómo comprobarlo en la web

Abre la página donde pusiste el archivo con **Ver en el sitio** y comprueba que se ve. Para una imagen, mira que se carga rápido y que no se corta.

## Errores frecuentes

| Qué ves                                                                | Por qué pasa                                                     | Qué hacer                                                            |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------- |
| Aviso «Falta el texto alternativo» o «Texto alternativo flojo»         | Está vacío, es muy corto, es genérico o es el nombre del fichero | Ábrela y descríbela                                                  |
| El archivo se rechaza                                                  | Formato no permitido, o pasa del tope                            | Mira «Imágenes: formatos y tamaños»                                  |
| «Este PDF aún no tiene sus «Páginas como imágenes»» en la vista previa | El PDF no se preparó para hojearse                               | Se abre en otra pestaña; pide al equipo técnico preparar las páginas |
| No puedes recortar la imagen                                           | El recorte del panel está desactivado                            | Recorta la foto antes de subirla                                     |
| No puedes eliminar un archivo                                          | Eres editor                                                      | Pídelo a un administrador, tras mirar **Dónde se usa**               |
