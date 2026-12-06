# Configuración: menú, pie, textos, buscador, correo, SEO, redirecciones y usuarios

<!-- Registro interno: verificado contra src/globals/{Cabecera,Pie,PaginasIndice,Buscador,CorreoFormularios,Seo}.ts, src/collections/{Redirects,Users,RegistroActividad,BusquedaSinResultado}.ts, src/lib/cabecera/apartados.ts y src/lib/panel/menu.ts (SOLO_ADMINISTRADOR). Probado en el preview: PENDIENTE. -->

En el bloque **Configuración y sistema** del menú está **Ajustes del sitio**, que reúne lo que afecta a todo el sitio: el menú y el pie, los textos de las páginas índice, el buscador, el correo de los formularios, los buscadores y las redirecciones. Debajo hay tres entradas sueltas: **Usuarios**, **Registro de actividad** y **Apariencia del panel**. Algunas solo las ve un administrador.

## Para qué sirve

Esta guía te dice dónde está cada ajuste y cómo cambiarlo. Cada apartado es corto: ve al que necesites.

## Antes de empezar

Mira «Roles y permisos»: **Redirecciones**, **Usuarios**, **Registro de actividad**, **Animaciones**, **Fuentes** y **Apariencia del panel** son solo para administradores, y no aparecen en el menú de un editor.

<!-- ayuda: cabecera -->

## Cabecera y menú

En **Ajustes del sitio › Cabecera y menú** se cambia la barra de arriba de todas las páginas.

1. En **Enlaces del menú** (hasta 8) pulsa **Añadir enlace**. Escribe el **Texto** y el **Enlace**: una ruta del sitio (`/…/`) o una dirección `https://` de otro sitio, que se abre en pestaña nueva.
2. Desmarca **Mostrar en el menú** para quitar un enlace sin borrarlo.
3. Arrastra las filas para ordenarlas. Si en escritorio no caben todos, los últimos pasan a un desplegable «Más»; en el móvil salen todos en lista.
4. Para los desplegables **Maquinaria pesada**, **Repuestos** y **Lubricantes**, cada apartado tiene **Nombre visible**, **Tipo** y, si es un enlace fijo, **Enlace**. Los tipos «Lista automática» se llenan solos con el catálogo; los «Enlace a la página de…» llevan a la página general; «Enlace fijo» es uno que escribes tú.
5. **Búsqueda de la tienda** (opcional) guarda la dirección de la búsqueda de la tienda, terminada en el parámetro de la consulta; los botones «Ver en la tienda» de los repuestos le añaden el nombre del repuesto. **Texto del botón** y **Enlace del botón** son el botón de la derecha de la cabecera.

![Ficha «Cabecera y menú» con «Enlaces del menú» abierto](capturas/panel-config-1.jpg)

### Cambiar el destino de Transporte e Industrial

Hoy **Transporte** lleva al inicio del sitio (`/`) e **Industrial** está oculto, hasta que haya una página para cada uno. Cuando la tengan:

1. Entra en **Ajustes del sitio › Cabecera y menú** y abre **Enlaces del menú**.
2. En la fila **Transporte**, escribe en **Enlace** el destino. Si es una página de este sitio, la ruta (`/…/`). Si es otro sitio, la dirección completa con `https://`.
3. En la fila **Industrial**, escribe su **Enlace** y marca **Mostrar en el menú**.
4. Pulsa **Guardar**.
5. Comprueba en el sitio que el enlace aparece en el menú de escritorio y en el del móvil, y que lleva a donde esperas.

![Aviso sobre Transporte e Industrial, encima de «Enlaces del menú»](capturas/panel-config-aviso-1.jpg)

<!-- ayuda: pie -->

## Pie de página

En **Ajustes del sitio › Pie de página**: **Lema de la tarjeta roja**, **Texto del botón de WhatsApp**, **Frase destacada de la empresa**, **Texto de la empresa**, **Columnas de enlaces** (cada una con **Título** y sus **Enlaces**) y **Enlaces legales**. Cada enlace de columna tiene **Texto**, **Tipo** («Página o dirección», «Teléfono de la empresa» o «Documento en el visor») y **Destino** o **Documento**. Una dirección `https://` de otro sitio se abre en pestaña nueva. La **Imagen decorativa** es una máquina recortada (PNG transparente) que asoma sobre la tarjeta roja, solo en escritorio.

<!-- ayuda: paginas-indice -->

## Textos de las páginas índice

En **Ajustes del sitio › Textos de las páginas índice** se cambian los títulos, textos, fotos de fondo y tarjetas de las páginas «Repuestos para maquinaria pesada», «Categorías técnicas», «Maquinaria pesada nueva», «Maquinaria pesada», «Maquinaria pesada usada», «Otros» de usada, «Lubricantes», «Trabaja con nosotros», el blog y «Contáctanos».

- En las páginas con **Tarjetas**, cada una tiene **Título**, **Enlace**, **Foto** (horizontal, de unos 800 × 530 px) y **Mostrar en la web**. Desmarcada, la tarjeta no se pinta pero se conserva.
- Todo campo vacío usa el texto de siempre.

<!-- ayuda: buscador, busquedas-sin-resultado -->

## Buscador del sitio y búsquedas sin resultado

- En **Ajustes del sitio › Buscador del sitio (sinónimos)**, **Sinónimos propios** son palabras que para tus clientes son lo mismo. Una línea por grupo, separadas por «=» o por comas: «dientes = gets = cuchillas». Quien busque una encuentra también lo de las demás. Ya vienen incluidos los más comunes.
- **Guardar las búsquedas sin resultado**, marcada, guarda lo que nadie encontró y cuántas veces. Nunca guarda datos de quien busca.
- **Ajustes del sitio › Búsquedas sin resultado** muestra esa lista: **Lo que buscaron**, **Veces** y **Última vez**. Úsala para añadir sinónimos o contenido que falta.

<!-- ayuda: correo-formularios -->

## Correo de los formularios

En **Ajustes del sitio › Correo de los formularios**:

- **Correo para solicitudes**: a este correo llega el aviso de cada formulario. Vacío, el correo de contacto de la empresa.
- **Correo para hojas de vida**: a este llegan las hojas de vida de «Trabaja con nosotros». Vacío, el correo para solicitudes.
- **Enviar la respuesta automática**, con su **Asunto** y su **Texto** (texto simple).
- Los administradores configuran además el servidor de correo (**Servidor**, **Cifrado**, **Puerto**, **Usuario**, **Contraseña**, **Correo del remitente**) y pueden pulsar **Enviar correo de prueba**.

Un editor puede ver esta ficha, pero no cambiarla. Los destinatarios solo cuentan en el sitio publicado.

<!-- ayuda: seo -->

## Buscadores e imágenes del sitio (SEO general)

En **Ajustes del sitio › Buscadores e imágenes del sitio** están el **Logo** (PNG con fondo transparente y letras oscuras, de al menos 520 px de ancho) y la **Imagen al compartir por defecto** (opaca, de 1200 × 630 px): la que sale al compartir en redes las páginas sin imagen propia. Sin ellas se usa el logo de siempre. Mira «SEO básico».

<!-- ayuda: redirects -->

## Redirecciones (solo administradores)

En **Ajustes del sitio › Redirecciones** cada fila lleva a quien entre por una dirección antigua (**Desde**) a la vigente (**Hacia**). El **Tipo** es 301 salvo que sea realmente temporal. **Origen** dice cómo se creó, y las automáticas no deben editarse a la ligera. Mira «Direcciones web».

<!-- ayuda: users -->

## Usuarios (solo administradores)

En **Usuarios** un administrador crea cuentas y elige el **Rol**: «Administrador — control total, incluidos usuarios» o «Editor — crea y edita contenido». Dos casillas conceden permisos especiales a un editor: **Puede cambiar direcciones web ya publicadas** y **Puede usar código**.

<!-- ayuda: registro-actividad -->

## Registro de actividad (solo administradores)

**Registro de actividad** dice quién cambió qué y cuándo: **Acción**, **Tipo**, **Dónde**, **Título del documento**, **Campos que cambiaron** (solo los nombres, nunca el contenido), **Usuario** y **Rol en ese momento**. No se puede editar ni borrar a mano, y lo más antiguo de un año se borra solo.

## Resultado esperado y cómo comprobarlo en la web

Tras guardar, abre la web y recarga con Ctrl + F5: el menú, el pie y los textos cambiados se ven en todas las páginas.

## Errores frecuentes

| Qué ves                                        | Por qué pasa                                      | Qué hacer                                                                 |
| ---------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------- |
| Un enlace del menú no aparece                  | **Mostrar en el menú** desmarcado, o hay más de 8 | Márcalo o quita otro                                                      |
| Un enlace lleva a una página inexistente       | La ruta está mal escrita                          | Escribe una ruta del sitio que empiece por «/» o una dirección `https://` |
| No ves **Redirecciones** o **Usuarios**        | Son solo para administradores                     | Pídelo a un administrador                                                 |
| No puedes cambiar el correo de los formularios | Un editor solo puede verlo                        | Pídelo a un administrador                                                 |
| Un sinónimo no funciona                        | Está en una línea con otra separación             | Una línea por grupo, con «=» o comas                                      |
