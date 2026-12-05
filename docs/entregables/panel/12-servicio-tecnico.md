# Servicio técnico: cambiar los textos, las fotos y los vídeos

<!-- Registro interno: verificado contra src/collections/PaginaInstitucional.ts (campo «Diseño»), src/collections/bloques/bloquesPagina.ts, src/lib/panel/menu.ts (entrada directa «Página de Servicio técnico») y docs/diseno/decisiones-servicio-lubricantes.md §2 y §7. Probado en el preview: PENDIENTE. -->

La página de **Servicio técnico** de la web cuenta qué hace el taller, cómo se alistan las máquinas, la posventa y qué hacer en caso de siniestro, y termina con un formulario para solicitar un técnico. Aquí aprendes a cambiar sus textos, sus fotos y sus vídeos.

## Para qué sirve

Mantener la página al día sin tocar su diseño: el diseño ya está hecho, tú cambias el contenido de cada sección.

## Antes de empezar

- Entra a **Página de Servicio técnico**. Es una página más del panel, con su propia entrada.
- La página se compone de **bloques**, uno por sección, cada uno con una **ancla** que lo identifica:

| Sección de la web          | Bloque en el panel          | Ancla          |
| -------------------------- | --------------------------- | -------------- |
| Cabecera de la página      | **Cabecera con vídeo**      | —              |
| El taller                  | **Presentación con imagen** | `taller`       |
| Alistamiento de maquinaria | **Vídeo de YouTube**        | `alistamiento` |
| Posventa                   | **Presentación con imagen** | `posventa`     |
| Siniestros                 | **Presentación con imagen** | `Siniestros`   |
| Solicitar un técnico       | **Formulario de contacto**  | `contacto`     |

- **No cambies las anclas.** La plantilla encuentra cada sección por su ancla; si la cambias, la sección deja de aparecer.
- El **Diseño** de la página (**Servicio técnico**) lo gestiona un administrador. No lo toques.

## Pasos: cambiar el texto o la foto de una sección

1. Abre **Página de Servicio técnico** y busca **Bloques de la página**.
2. Abre el bloque de la sección que quieras cambiar.
3. En un bloque **Presentación con imagen**, cambia el **Título**, el **Texto** o la **Imagen**. La imagen va a un lado del texto (debajo, en móvil). Si la imagen transmite información, cuida su texto alternativo.
4. Pulsa **Guardar borrador** para guardar sin publicar, o **Publicar** para que se vea (esta página tiene borradores: mira «Borrador, publicar y programar»).

![«Bloques de la página» de la página de Servicio técnico, con el bloque del taller abierto](capturas/panel-servicio-1.jpg)

## Pasos: cambiar la cabecera

En **Cabecera con vídeo**:

1. **Título.** Es el título principal de la página (su `<h1>`). Úsalo una sola vez.
2. **Vídeo de fondo.** En bucle y sin sonido; su póster se ve mientras carga. Opcional.
3. **Imagen de fondo.** Se usa si no hay vídeo.

Los vídeos se suben antes a **Fotos y archivos › Vídeos**, hasta 4 MB.

## Pasos: cambiar el vídeo de alistamiento

En el bloque **Vídeo de YouTube**:

1. **Enlace de YouTube.** Se abre en una ventana desde youtube-nocookie.com, y solo al pulsar «reproducir»: hasta entonces no se carga nada de YouTube.
2. **Imagen de portada del vídeo.** La que se ve antes de reproducir. Sin ella, un fondo oscuro con el botón.
3. **Descripción del vídeo de YouTube (opcional).** El recuadro de texto bajo el vídeo.
4. **Vídeo del taller (opcional)** y **Vídeo de fondo (opcional).** Un vídeo de **Vídeos** que se pinta junto al de YouTube. Solo los usa el diseño «Servicio técnico».

## Pasos: cambiar el formulario de contacto

En **Formulario de contacto**, cambia el **Título**, el **Texto** (una o dos líneas bajo el título) y el **Texto del botón**. Vacío, el botón dice «Enviar solicitud». Las solicitudes que lleguen aparecen en **Solicitudes y contacto**: mira esa guía.

## Resultado esperado y cómo comprobarlo en la web

1. Pulsa **Ver en el sitio** (si guardaste un borrador, lo verás tú, con tu sesión; los clientes ven lo publicado).
2. Baja por la página y comprueba cada sección: texto, foto o vídeo.
3. Comprueba que los enlaces internos, como `/servicio-tecnico/#taller`, siguen llevando a su sección.

## Errores frecuentes

| Qué ves                      | Por qué pasa                         | Qué hacer                                   |
| ---------------------------- | ------------------------------------ | ------------------------------------------- |
| Una sección desapareció      | Se cambió su **Ancla**               | Pon de nuevo el valor de la tabla de arriba |
| El vídeo no se reproduce     | El enlace de YouTube no es válido    | Pega el enlace completo del vídeo           |
| La foto se ve borrosa        | Es pequeña                           | Sube una de mayor tamaño                    |
| Guardaste y la web no cambia | Guardaste un borrador, no publicaste | Pulsa **Publicar**                          |
| El vídeo de fondo no sube    | Pesa más de 4 MB                     | Comprímelo y vuelve a subirlo               |

## Para saber más

- La diferencia entre **Guardar borrador** y **Publicar** está en «Borrador, publicar y programar».
- Las otras páginas de la web, como Nosotros, se editan igual: mira «Páginas».
