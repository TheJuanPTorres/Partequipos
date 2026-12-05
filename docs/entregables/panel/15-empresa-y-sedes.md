# Empresa y sedes

<!-- Registro interno: verificado contra src/collections/Sede.ts, src/globals/Seo.ts (grupo «Contacto de la empresa»), src/globals/VacantesBuk.ts y src/lib/panel/menu.ts (ENTRADAS_DIRECTAS: «Datos de la empresa y redes»). Probado en el preview: PENDIENTE. -->

Este grupo reúne lo que la web dice de la empresa: las **sedes** del mapa de la portada, los **datos de contacto y redes**, y la página **Trabaja con nosotros**.

## Para qué sirve

Con esta guía cambias un teléfono o un horario, añades una sede al mapa o apagas la lectura de vacantes.

## Antes de empezar

- Para una sede nueva necesitas su ciudad, su dirección y, si puedes, el enlace de Google Maps.
- Los datos de la empresa se editan una sola vez y se ven en todo el sitio (cabecera, pie, Contáctanos y los datos que leen los buscadores).

## Pasos: cambiar teléfono, correo, redes u horario

1. Entra a **Empresa y sedes › Datos de la empresa y redes**.
2. En **Contacto de la empresa** cambia **Teléfono**, **WhatsApp** (vacío, usa el teléfono), **Correo de contacto**, **Dirección** o **Ciudad**.
3. En **Redes sociales** pon la dirección completa de cada perfil oficial. En el pie salen LinkedIn, X, Facebook, Instagram, TikTok y YouTube, en el orden en que estén aquí.
4. En **Horario de atención** añade un tramo por grupo de días con el mismo horario: **Días**, **Abre** y **Cierra**. Por ejemplo, lunes a viernes de 08:00 a 17:30.
5. Pulsa **Guardar**.

![Formulario «Contacto de la empresa» con Teléfono, WhatsApp, Correo, Dirección y Ciudad](capturas/panel-empresa-1.jpg)

> Esta misma ficha tiene también **Logo** e **Imagen al compartir por defecto**: mira «Ajustes del sitio › Buscadores e imágenes del sitio».

<!-- ayuda: sedes -->

## Pasos: añadir una sede

1. Entra a **Empresa y sedes › Sedes** y pulsa **Crear**.
2. Escribe el **Nombre** («Bogotá»): la ficha dice «Sede <nombre>». Escribe la **Ciudad** y el **Departamento**.
3. Escribe la **Latitud** y la **Longitud**: son las del punto en el mapa.
4. En **Líneas de negocio**, añade una por cada negocio de la sede: **Línea** (por ejemplo «Maquinaria»), **Dirección**, **Teléfono** (con indicativo, opcional) y **Enlace de Google Maps**. Para copiar el enlace: en Google Maps busca el sitio, pulsa **Compartir** y luego **Copiar enlace**, y pégalo (empieza por `https://maps.app.goo.gl/`).
5. Sube la **Foto** (recomendado 1.200 × 900 px) y elige el **Tipo de sede**: «Principal» o «Secundaria». En el mapa la principal lleva un punto más grande.
6. Arrastra las sedes en la lista, o usa **Orden** (menor primero), para ordenarlas.
7. Guarda.

![Ficha de una sede con Nombre, Ciudad, Departamento, Latitud, Longitud y una línea de negocio abierta](capturas/panel-empresa-2.jpg)

<!-- ayuda: vacantes-buk -->

## Trabaja con nosotros

La página `/nosotros/trabaja-con-nosotros/` muestra las vacantes que lee del portal de empleo de Buk. En **Empresa y sedes › Trabaja con nosotros**:

- **Leer vacantes de Buk**: desmarcada, la página no lee Buk y muestra solo el aviso de que no hay vacantes, con el enlace al portal.
- **Última lectura correcta**, **Vacantes en esa lectura**, **Último intento** y **Error del último intento** son informativos. Si el error tiene texto, la última lectura falló y la página sigue con la última lectura correcta.

Los textos de esa página (títulos, foto de fondo) se cambian en «Textos de las páginas índice».

## Resultado esperado y cómo comprobarlo en la web

- **Datos de la empresa:** mira el pie de página y `/contactanos/`.
- **Sede:** en la portada, en la sección de sedes, comprueba que aparece su punto en el mapa o su tarjeta con la foto.

## Errores frecuentes

| Qué ves                                          | Por qué pasa                                                 | Qué hacer                                        |
| ------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------ |
| La sede no aparece en el mapa                    | Falta **Latitud** o **Longitud**, o están al revés           | Revisa los dos números                           |
| «Ver en Google Maps» lleva a un sitio aproximado | No hay **Enlace de Google Maps**                             | Pega el enlace de «Compartir»                    |
| Una red social no sale en el pie                 | No es de las seis del pie, o no tiene la dirección completa  | Pon la dirección entera del perfil oficial       |
| No salen vacantes                                | **Leer vacantes de Buk** desmarcado, o Buk no tiene vacantes | Revisa la casilla y **Error del último intento** |
