# Guía breve del editor — panel de partequipos.com

Para quien carga y mantiene el contenido del sitio. No hace falta saber nada
técnico. Si algo de esta guía no coincide con lo que ves en el panel, avisa al
equipo técnico: la guía se corrige, no tú.

---

## 1. Entrar

- El panel está en **`/admin`** del sitio (por ejemplo,
  `https://partequipos.vercel.app/admin`).
- Entras con tu correo y tu contraseña. Las cuentas las crea un
  **administrador**; no hay registro abierto.
- **Contraseña:** mínimo 12 caracteres. Mejor una frase larga que una palabra
  con símbolos. No se aceptan las obvias ni las que llevan tu correo.
- **La sesión dura 8 horas.** Después vuelve a pedirte la contraseña.
- **5 intentos fallidos bloquean la cuenta 30 minutos.** Si te pasa, espera o
  pide ayuda a un administrador. La pantalla no dice si la cuenta está
  bloqueada (así no revela qué correos existen): da el mismo «Correo o
  contraseña incorrectos» con una contraseña mala, un correo mal escrito o la
  cuenta bloqueada. Si después de comprobar los dos sigue saliendo, espera
  30 minutos o pide ayuda a un administrador.
- **«Continuar con Microsoft»** sale con «Próximamente»: todavía no funciona.
  Se entra con correo y contraseña.
- **¿Olvidaste la contraseña?** Hoy el aviso por correo no está activado, así
  que el enlace de recuperación no te llegará. Pide a un administrador que te
  ponga una nueva.
- Puedes cambiar tu propia contraseña en tu perfil (arriba a la derecha, o en
  **Usuarios**, donde solo te ves a ti).
- El panel tiene **modo claro y oscuro**, según la preferencia de tu equipo.

## 2. Qué puede hacer cada uno

| Puedes…                                           |  Editor  | Administrador |
| ------------------------------------------------- | :------: | :-----------: |
| Crear y editar catálogo, páginas, blog e imágenes |    ✅    |      ✅       |
| Ver las solicitudes y marcarlas atendidas         |    ✅    |      ✅       |
| Cambiar el menú, el pie y los datos de la empresa |    ✅    |      ✅       |
| **Borrar** cualquier cosa                         |    ❌    |      ✅       |
| Redirecciones                                     | solo ver |      ✅       |
| Crear usuarios y cambiar roles                    |    ❌    |      ✅       |

**Por qué el editor no borra:** borrar no tiene papelera ni vuelta atrás, y
una ficha borrada es una dirección que Google ya conocía y deja de existir.
Para retirar algo sin borrarlo hay alternativas (ver §6); si de verdad hay que
borrar, pídelo a un administrador.

## 3. Lo más importante: guardar es publicar

**Casi todo se publica al guardar.** Al pulsar **Guardar**, el cambio está en el
sitio público: en cuanto alguien recarga la página, lo ve.

**Salvo en los artículos del blog y en las páginas**, que tienen borradores:
«Guardar borrador» guarda sin publicar, «Ver en el sitio» enseña el borrador
(solo a quien tiene sesión en el panel) y «Publicar» lo pone en la web. Cada
publicación queda en **Versiones**, y desde ahí se puede volver a una anterior.

**Programar la publicación (artículos y páginas).** En la flecha junto a
«Publicar», **Programar publicación** deja elegir el día y la hora (reloj de
24 h, de 5 en 5 minutos) para **publicar** o **despublicar**. Se publica lo
último guardado en ese momento: guarda el borrador antes de programar. La lista
**Próximos eventos** del mismo cuadro enseña lo programado y deja quitarlo.

> **Aviso:** lo programado **no se publica solo hasta que se active la
> ejecución automática** (un cron de Vercel, pendiente). Mientras tanto queda
> guardado y en espera: si es urgente, publícalo a mano. Una vez activa, la
> publicación sale con unos minutos de retraso sobre la hora elegida (como mucho,
> el intervalo con que corra el cron).

Consecuencias prácticas:

- **Un artículo a medio escribir se publica al guardar.** Redáctalo fuera
  (Word, Google Docs) y pégalo en el panel cuando esté terminado.
- **Revisa antes de guardar**, sobre todo títulos y precios o datos técnicos.
- **El menú, el pie y los datos de la empresa (horario, contacto, logo)
  afectan a todas las páginas a la vez.**
- Fuera de artículos, páginas y fichas de producto no hay historial de
  versiones: si cambias un texto, el anterior no se guarda. Si es largo o
  delicado, copia el original antes.

## 4. El menú del panel

A la izquierda, en grupos:

| Grupo              | Qué hay                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- |
| Mensajes recibidos | **Solicitudes y contacto**: lo que llega de los formularios, con el número de las que siguen sin atender |
| Portada            | La **portada** (abre su ficha), testimonios y preguntas frecuentes                                       |
| Maquinaria         | Máquinas nuevas y usadas; marcas, tipos y categorías; los textos de las fichas                           |
| Repuestos          | Modelos, marcas, tipos de equipo, categorías técnicas y los textos de las páginas de repuestos           |
| Lubricantes        | Marcas y líneas y productos                                                                              |
| Servicio técnico   | La página de Servicio técnico (abre su ficha)                                                            |
| Blog               | Artículos y categorías del blog                                                                          |
| Páginas            | Las páginas del sitio: institucionales, legales y páginas nuevas (campañas, avisos…). Ver §5.11          |
| Empresa y sedes    | Datos de la empresa y redes, sedes y «Trabaja con nosotros»                                              |
| Fotos y archivos   | Imágenes, documentos (PDF) y vídeos                                                                      |
| Configuración      | Cabecera y menú, pie, textos de las páginas índice, buscadores y correo                                  |

El Administrador ve además, en Configuración, Redirecciones, Usuarios,
Animaciones y Fuentes.

Dentro de cada grupo, primero va lo que más se edita (los modelos, los
equipos) y después sus clasificaciones.

En los listados, los **estados** salen como etiquetas de color con su
texto («Disponible», «Borrador», «Nueva»…), las **fechas** como «hace 2 días»
(pasa el ratón o llega con el tabulador para ver la fecha exacta) y los
equipos, modelos y artículos llevan una **miniatura** de su primera foto.

**Vista rápida:** pulsa la **miniatura** de una fila (equipos, modelos, marcas, tipos, categorías y artículos) y se abre una ventana con todas sus fotos en grande y sus datos principales, sin salir de la lista; desde ahí puedes ir a «Editar», a «Ver en el sitio» (si se ve en la web) o pasar a la fila «Anterior» o «Siguiente». El **nombre** de la fila sigue abriendo la ficha; la ventana se cierra con la X o con Esc.

En cada listado puedes **buscar** (en modelos y equipos nuevos, también por
código, p. ej. «320D»), **ordenar** pulsando en una columna y **filtrar** con
el botón «Filtros».

**Ver en el sitio:** en las fichas con página pública (marcas, tipos y
modelos de repuesto; marcas, tipos y equipos nuevos de maquinaria; categorías
de maquinaria nueva y usada; marcas de maquinaria usada; lubricantes;
páginas, artículos y categorías del blog), arriba del formulario hay un botón **«Ver en el sitio»** que abre esa
página en otra pestaña. Sale cuando la ficha ya está guardada; en móvil es solo
el icono. Lo que no tiene página propia (equipos usados, categorías técnicas,
sedes, testimonios, solicitudes…) no lo lleva.

### La portada del panel

Al entrar ves el **panel de control**:

- **Necesita atención:** solo lo que hay que mirar (solicitudes nuevas, fichas
  sin fotos, imágenes con el texto alternativo flojo…), cada cosa con un enlace
  a la lista ya filtrada. Si no hay nada, dice «Todo en orden».
- **Accesos rápidos:** nueva máquina, nuevo artículo, subir imagen y subir
  documento.
- **Secciones:** una tarjeta por grupo del menú, con cuántas fichas hay en cada
  lista. El **+** crea una ficha nueva en esa lista.
- **Lo último modificado:** las últimas fichas que se han tocado, quién y cuándo
  (pasa el ratón por la fecha para ver la exacta). Si sale «—», la ficha se
  modificó antes de que el panel guardara quién edita, o esa persona ya no
  tiene usuario. Las solicitudes no salen
  aquí.

Solo ves lo que tu usuario puede abrir.

### Los avisos del panel

Algunas pantallas muestran un **recuadro de aviso** (con un icono a la
izquierda) cuando algo merece tu atención. Ninguno bloquea nada; solo avisan:

| Dónde                                      | Qué dice                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| Equipos nuevos, equipos usados y modelos   | «Esta ficha no tiene fotos»: en el sitio sale sin imagen                   |
| Equipos usados con «Disponible» desmarcado | «Este equipo no sale en el sitio» hasta que lo vuelvas a marcar            |
| Testimonios sin la autorización marcada    | Que primero hay que marcar la autorización firmada para poder publicarlo   |
| Imágenes                                   | Cuántas tienen el texto alternativo flojo y cuáles                         |
| Páginas con bloques                        | Que «Contenido» y «Secciones con ancla» no se muestran                     |
| Ficha técnica de un equipo nuevo           | Cuántas filas llevan «Destacar» (máximo 4), en rojo si pasas de 4          |
| SEO y datos de la empresa                  | «El sitio todavía está cerrado a buscadores» mientras dure la demostración |
| Redirecciones                              | Un ejemplo de cómo se escriben «Desde» y «Hacia»                           |
| Solicitudes                                | Cómo atenderlas: por tu canal habitual y cambiando el estado a «Atendida»  |

## 5. Tareas frecuentes

### 5.1 Atender una solicitud

1. **Mensajes recibidos → Solicitudes y contacto.** Lo más nuevo sale primero.
2. Ábrela, atiende al cliente por tu canal habitual.
3. Cambia **Estado** a **Atendida** y guarda.

**Contienen datos personales** (nombre, correo, teléfono). No se copian a hojas
de cálculo ni se reenvían fuera de la empresa sin necesidad: los protege la
Ley 1581 de 2012. No se borran: marcarlas atendidas conserva el historial.

### 5.2 Añadir un modelo de repuesto

1. **Repuestos → Modelos → Crear.**
2. **Nombre** (p. ej. «CAT 320D»). La **dirección web** se crea sola al guardar.
3. **Primero la marca, después el tipo de equipo.** El desplegable de tipos
   solo enseña los de la marca elegida. Si cambias la marca, vuelve a elegir
   el tipo: el panel no deja guardar un tipo de otra marca.
4. **Código** (p. ej. «320D»), descripción e imágenes.
5. **Buscadores y redes sociales** (opcional): ver §8.
6. Guardar.

Equipos nuevos (**Maquinaria → Equipos nuevos**) funcionan igual: marca, luego
tipo. Además llevan puntos destacados y ficha técnica: copia los datos tal
como los publica el fabricante, con su unidad («20.500 kg»). Si no hay dato
oficial, no lo pongas.

- **Los datos junto al título de la ficha: como mucho 5** (regla del
  cliente). Salen solos de la ficha técnica, en este orden de prioridad:
  **potencia neta, peso operativo, motor, fuerza de tracción máxima y ancho
  de la zapata** (se reconocen por la etiqueta, con o sin tildes ni
  mayúsculas). Si falta alguna, se completa hasta 5 con las **siguientes filas
  de la ficha técnica, en el orden en que están**; con menos filas, las que
  haya. El orden de las filas importa: lo que quieras ver antes, más arriba.
- **«Destacar» en la ficha técnica:** elige los datos de la tarjeta del equipo
  en la **página de su marca** (hasta 4). No cambia la ficha del equipo. Al
  marcarla aparece **«Icono»** («Peso», «Potencia», «Motor»…; sin elegir,
  «Otro dato»). Bajo la ficha técnica, un contador dice cuántas llevas; con
  una quinta marcada se pone en rojo y el panel no deja guardar.
- **«Ficha técnica completa (PDF)»:** súbelo ahí mismo con **«Crear»**, o
  elige uno ya subido. Solo PDF, **máximo 30 MB**. Sale en la ficha como el
  botón **«Ficha técnica»**, que abre el PDF como un libro (el visor) en una
  ventana sobre la ficha; sin PDF, el botón no aparece. Para el visor, el PDF
  necesita sus **«Páginas como imágenes»** (en **Fotos y archivos → Documentos**); las
  genera un script al importarlo. Sin ellas, el botón abre el PDF en otra
  pestaña.
- **«Vista 360 (enlace)»** (opcional): el enlace de la vista 360 del equipo,
  empezando por `https://`. Sale el botón **«Ver en vista 360»** sobre la
  galería, que la abre en una ventana sobre la ficha. Vacío, no hay botón.
- **La imagen del recuadro «Contáctanos para recibir asesoría»**, al final de
  todas las fichas, es la misma para todas: está en **Maquinaria → Textos de las
  fichas**.

### 5.3 Equipos usados y sus marcas

- **Maquinaria → Equipos usados.** No tienen página propia: salen en la
  página de su **categoría** y en la de su **marca**, donde el visitante puede
  filtrar por marca o tipo de máquina, año, horas de uso y peso, y ordenar.
  Por eso conviene rellenar **año, horómetro y peso operativo**: una unidad
  sin año, por ejemplo, no sale al filtrar por año.
- **«Marca»** es una lista: elige la marca. Si no está, créala ahí mismo con
  el **«+»**; tendrá su propia página. El **modelo** es texto libre.
- **«Ficha técnica (PDF)»** es opcional. Con un PDF, la tarjeta de la unidad
  en la portada muestra el botón **«Ficha técnica»**; sin él, el botón no
  sale. En la portada salen las tres unidades disponibles modificadas más
  recientemente de cada pestaña (Excavadoras, Otros y Aditamentos).
- **Maquinaria → Marcas de maquinaria usada:** cada marca tiene su página
  (`…/maquinaria-pesada-usada/marcas/<marca>/`), con sus unidades
  disponibles. Puedes escribir su descripción, su SEO y, si la vendemos
  nueva o tenemos repuestos, enlazarla a esa marca (su página enlazará a la
  otra). Una marca **sin unidades disponibles** no sale en Google ni en el
  índice de usados hasta que tenga alguna.
- Ninguna categoría de usados puede llamarse «marcas» ni «otros»: son las
  direcciones de las páginas de marca y de «Otros».
- **Maquinaria → Categorías de maquinaria usada → «Agrupar en «Otros»».** En
  el menú y en la página «Maquinaria pesada usada» solo salen Excavadoras,
  Aditamentos y «Otros», como en la web anterior. Marcada (lo normal), la
  categoría sale dentro de «Otros»; desmarcada, sale sola en el primer nivel,
  en el lugar de su **«Orden en el primer nivel»**. Los textos de la página
  «Otros» están en **Configuración → Textos de las páginas índice**.
- **Al venderse, desmarca «Disponible»** en vez de borrarlo. Si fue un error,
  se vuelve a marcar.
- «Pestaña en la portada»: por defecto, según su categoría; elige
  «Aditamentos» si es un aditamento.

### 5.3 bis Páginas de marca de repuestos

- Cada **marca de repuestos** (**Repuestos → Marcas de repuestos**) tiene su
  página. En la ficha de la marca: **descripción** (la presentación bajo el
  título), **logo** (fondo transparente; hoy va sobre una placa oscura,
  porque los logos del cliente son blancos), **fondo del encabezado** (foto
  de obra, opcional) y **Buscadores y redes sociales** (§8). Al compartir la
  página en WhatsApp o LinkedIn sale la imagen que elijas en ese bloque o, si
  no eliges ninguna, la imagen al compartir por defecto del sitio: el logo no,
  porque es blanco y no se vería.
- Los **tipos de equipo** llevan una **imagen de la tarjeta** opcional: la
  foto de su tarjeta en la página de la marca.
- **Series** (opcional, en el tipo de equipo): si los modelos de un tipo se
  reparten por serie del fabricante —como Hitachi, con **EX** y **ZAXIS**—,
  añade una fila por serie, con su nombre y su foto, en el orden en que
  quieras las tarjetas. La página de la marca pinta entonces **una tarjeta por
  serie** en lugar de la del tipo, y la página del tipo agrupa los modelos por
  serie. En cada **modelo**, el campo **Serie** dice a cuál pertenece (tiene
  que ser una de las de su tipo; si no, no deja guardar). Un modelo sin serie
  sale al final, en «Otros modelos».
- **Otras entradas de la lista de modelos** (opcional, en el tipo de equipo):
  lo que la lista de la página del tipo nombra sin ser un modelo de ese tipo.
  Con **Enlaza a la ficha de**, enlaza a la ficha de otro modelo. Con solo el
  **texto** (un modelo que no tiene ficha) **no se muestra en la web** ni
  cuenta en los totales: queda guardada por si un día tiene ficha. En un tipo con
  series, la **serie** dice en qué grupo sale. Salen **al final** de la lista
  (o de su serie), en el orden de sus filas: arrástralas para cambiarlo.
- **Cuelga de** (en el tipo de equipo): casi siempre vacío. Solo sirve para
  conservar una dirección web antigua en la que un tipo colgaba de otro, como
  la **Excavadora de CASE**, que cuelga de **Cargador frontal**: su página y
  las de sus modelos quedan bajo la de ese tipo. Cambiarlo cambia la dirección
  web (el sitio crea la redirección).
- Las **categorías técnicas** son las mismas en todas las marcas: su
  **icono**, su **enlace** y su **posición en las páginas de marca** se
  editan en cada categoría (**Repuestos → Categorías técnicas**).
  **«Título de la sección de tipos»** cambia el título que va encima de las
  tarjetas de su página; vacío, el sitio escribe «Elige el repuesto de … que
  necesitas» con el nombre de la categoría.
- Lo común a todas las páginas de marca (títulos de las secciones, el
  contacto y los testimonios) está en
  **Repuestos → Textos de las páginas de repuestos**. Un título vacío
  esconde su sección: cada campo dice cuál.

### 5.4 Escribir un artículo del blog

1. **Recuerda §3: se publica al guardar.** Tenlo terminado antes.
2. **Blog → Artículos → Crear.** Título, categoría y **fecha de
   publicación** (ordena el blog y es la que ven los buscadores).
3. **Entradilla:** el resumen que sale en el listado y al compartir.
4. **Imagen destacada:** sale en el listado y al compartir en redes.
5. La dirección web sale del título. **No puede repetir la de una página** del sitio
   (artículos y páginas comparten las direcciones `partequipos.com/<dirección>/`);
   si coincide, el panel te lo dice y tienes que elegir otro.

### 5.5 Subir imágenes

- **Fotos y archivos → Imágenes**, o directamente desde el campo de imagen de una
  ficha.
- **Formatos: JPEG, PNG o WebP.** Ni SVG, ni PDF, ni AVIF, ni HEIC (las fotos
  del iPhone): conviértelas antes. El panel lo comprueba por el contenido, no
  por el nombre del fichero.
- **Se reducen solas al subir.** El panel deja cada imagen en **3840 px de
  ancho como mucho** (una más pequeña no se amplía) y la guarda en **WebP**;
  por eso el nombre guardado acaba en `.webp`. Las imágenes que ya estaban no
  cambian.
- **Máximo 15 MB por imagen, ya reducida** (y 60 MB el original). Si el
  original pesaba 8 MB o más, el panel avisa: se sube igual, pero conviene
  exportarlas a 3840 px de ancho. Las fichas en PDF (**Documentos**) admiten
  hasta **30 MB**.
- **Texto alternativo, obligatorio:** describe lo que se ve, como se lo
  contarías a alguien por teléfono. «Excavadora Hitachi ZX200 trabajando en una
  obra», no «foto1» ni «imagen». Lo leen los lectores de pantalla y los
  buscadores. **El panel no deja guardar** uno vacío, de menos de 5 letras,
  genérico («imagen», «foto 3») o igual al nombre del fichero.
- **Encima de la lista de Imágenes** sale un aviso si alguna ya guardada tiene
  el texto flojo, con el motivo y el enlace para arreglarla.
- **Recorta antes de subir.** El recorte del panel está desactivado a
  propósito.
- **Punto focal:** al abrir una imagen puedes marcar qué parte es la
  importante. Cuando el sitio tiene que recortarla para encajarla (por ejemplo,
  en la portada), conserva esa zona.
- Fotos grandes, sí; enormes, no: con 2.000–2.500 px de ancho sobra.
- **Vista previa (el ojo):** en la lista de Imágenes y al «Elegir existente»
  desde una ficha, el ojo de cada fila abre la imagen en grande, con sus
  medidas y su peso, y **«Dónde se usa»**: las fichas que la tienen puesta.
  Mira ahí antes de borrar una. Esc o la X la cierran, sin perder lo elegido.

### 5.6 Subir vídeos

- **Fotos y archivos → Vídeos.** MP4 o WebM, **máximo 4 MB**. Si pesa más, hay que
  exportarlo con más compresión.
- **Imagen de póster, obligatoria:** es lo que se ve antes de que cargue y para
  quien tiene el movimiento reducido activado.
- **Qué muestra el vídeo:** descríbelo siempre, aunque sea decorativo.

### 5.6 bis Un PDF para leer como libro («Documento en visor»)

- **Vista previa (el ojo)** en **Fotos y archivos → Documentos** (y en Vídeos
  y Fuentes): abre el PDF como libro si ya tiene sus «Páginas como imágenes»
  (si no, el enlace para abrirlo en otra pestaña), con el número de páginas,
  el peso y **«Dónde se usa»**.
- En una página, el bloque **«Documento en visor»** muestra un PDF de
  **Fotos y archivos → Documentos** como un libro: se pasan las páginas, hay
  miniaturas, zoom, pantalla completa y el botón **«Descargar PDF»**. Se puede
  añadir en **«Bloques»** de la página o **dentro de un texto**: en el editor
  de texto, con el botón «+» o escribiendo «/», elige «Documento en visor».
- Para verse como libro, el documento necesita sus **«Páginas como
  imágenes»**. Las genera un script al importar el PDF; pídelo al equipo
  técnico cuando subas uno nuevo. Mientras no las tenga, el bloque muestra
  solo el enlace para descargarlo.
- **Si cambias el PDF** de un documento, hay que volver a generar sus páginas:
  si no, el visor seguiría mostrando las del PDF anterior.

### 5.7 Testimonios, preguntas frecuentes y sedes

- **Testimonios:** son de personas reales. **No se pueden publicar sin marcar
  la autorización de uso**, con su fecha y dónde está el documento firmado. Si
  una persona pide retirar su testimonio, desmarca «Publicado» (o la
  autorización) y guarda.
- **Preguntas frecuentes:** solo salen las marcadas como publicadas.
- **Orden:** en testimonios, preguntas y sedes, el número menor sale primero.

### 5.8 La portada

- Es la página de tipo «Portada» (ruta `inicio`) en **Portada → Portada** (o en Páginas → Páginas).
- **Hero (carrusel):** cada diapositiva lleva título, párrafo, imagen de fondo,
  una versión **vertical para móvil** (recomendada: el móvil carga mucho más
  rápido) y, si quieres, la máquina recortada en PNG transparente.
- **Diapositiva solo con la foto:** arriba de cada diapositiva hay tres
  casillas, marcadas por defecto: **Mostrar título**, **Mostrar texto
  circular** y **Mostrar recuadro de descripción** (el vidrio con el párrafo y
  el «+»). Desmarca las tres y la diapositiva se ve solo con su foto de fondo
  (y la máquina, si la pusiste). El **título sigue siendo obligatorio**
  aunque no se vea: lo leen los lectores de pantalla y da nombre a la
  diapositiva en los puntos del carrusel. Al desmarcar una casilla, sus campos
  se esconden en el panel, pero lo escrito no se borra: si vuelves a
  marcarla, reaparece.
- **Tipografía del título:** cada diapositiva tiene el grupo «Tipografía del
  título» para cambiar la fuente, el grosor, el tamaño (escritorio, tablet y
  móvil), el interlineado, el interletrado, las mayúsculas, la alineación, el
  color y la posición del título en cada tamaño de pantalla. **Todo es
  opcional:** lo que dejes vacío se queda como siempre. Para usar una fuente
  propia, súbela antes en **Configuración → Fuentes** (solo el Administrador) (WOFF2, o WOFF/TTF, y con
  licencia para web). Si eliges un color que puede leerse mal sobre la foto,
  el panel te avisa, pero no te impide guardar.
- **Si una diapositiva no tiene la versión vertical, el panel lo avisa** encima
  del campo. En la primera es importante: es lo primero que se ve, y sin ella
  el teléfono descarga la foto de escritorio en grande (la portada llegó a
  tardar 7 s en móvil). Sube un recorte vertical de la misma foto, por ejemplo
  de 1080 × 1620.
- Cada sección de la portada tiene su bloque en esa página. Lo que dejes vacío
  no se pinta.
- **Los espacios no se eligen en el panel.** La separación entre secciones y
  los huecos de dentro de cada una (del título al contenido, del contenido al
  borde y de los botones al borde) son fijos y los mismos en todo el sitio:
  entre 16 y 32 px por dentro, según el tamaño de la pantalla. Si un texto
  largo o una imagen muy alta deja una sección descompensada, se arregla
  acortando el texto o cambiando la imagen, no con líneas en blanco.
- **Venta de repuestos, «Alineación del título»:** el título de esa sección
  puede ir a la **izquierda**, **centrado** (así viene por defecto) o
  **justificado**. El «Texto bajo el título» tiene su propia alineación, en el
  campo de al lado.
- **Venta de repuestos, botón bajo el título:** entre el título y el texto
  hay un botón rojo, **«Ver todos los repuestos»**, que lleva al índice de
  repuestos. Su texto y su enlace se cambian en «Texto del botón bajo el
  título» y «Enlace del botón bajo el título»; va alineado como el título. Con
  el texto vacío, el botón no sale.
- **Marcas de repuestos (la banda de logos):** en el grupo «Sección «Marcas de
  repuestos» de la portada», el campo **«Marcas de la banda»** decide qué
  logos salen y en qué orden. Con **«Añadir»** eliges una de dos clases de
  fila:
  - **Marca de repuestos:** una marca que ya existe (cada una solo una vez).
    Sale con su logo de siempre y lleva a su página. El logo se cambia en la
    marca (**Repuestos → Marcas de repuestos**).
  - **Logo libre:** un fabricante de repuestos que no es marca de maquinaria
    (Donaldson, Berco, ESCO…). Lleva el **logo** (PNG o WebP con fondo
    transparente, subido antes en **Fotos y archivos → Imágenes**; un SVG se convierte
    antes a PNG, porque «Imágenes» no lo admite), el **nombre** (lo
    leen los lectores de pantalla) y, si quieres, un **enlace**: una ruta del
    sitio (`/…/`) o una dirección `https://` de otro sitio, que se abre en otra
    pestaña con un icono. Sin enlace, el logo no es un enlace. No crea ninguna
    página.

  **Arrastra** las filas para ordenarlas: la banda las pinta en ese orden. Para
  quitar una, usa el menú de la fila. **Si dejas el campo vacío, salen todas las
  marcas de repuestos por orden alfabético**, como hasta ahora. Una marca sin
  logo no sale.

### 5.9 Menú, pie y datos de la empresa

- **Menú principal (cabecera):** enlaces del menú y botón. Los desplegables de
  «Maquinaria Pesada», «Repuestos» y «Lubricantes» se llenan **solos** con las
  marcas, los tipos y las categorías del catálogo: al crear una marca o un
  tipo, sale en el menú sin hacer nada más.
  - **Orden de la barra:** arrastra las filas de «Enlaces del menú». Los que
    no caben en escritorio pasan solos al desplegable «Más», en ese mismo
    orden.
  - **Apartados de cada desplegable:** en «Desplegable «Repuestos»:
    apartados» (y lo mismo en Maquinaria pesada y Lubricantes) hay una fila por
    apartado: «Ver todos los repuestos», «Repuestos por marca», «Repuestos por
    categoría técnica» y «Política de garantías y repuestos». **Arrastra** las
    filas para cambiar el orden, cambia el «Nombre visible» o desmarca
    «Mostrar» para quitar una sin borrarla. Vale para el menú de escritorio y
    para el del móvil.
    - Una **lista automática** se llena sola; su orden interno (las marcas,
      las categorías) es el de su colección, que se cambia arrastrando en la
      lista de esa colección. Cada lista automática va una sola vez.
    - Un **enlace fijo** lleva a la dirección que escribas (una ruta del sitio
      o https://). Puedes añadir los que quieras con «Añadir Apartado».
    - Si borras todas las filas de un desplegable, vuelve el menú de siempre.
      Si las ocultas todas, esa entrada de la barra deja de desplegarse y
      queda como enlace.
  - **Logos de marca en el menú:** salen con sus colores. Si el logo de una
    marca es blanco o muy claro, marca en esa marca la casilla «Pintar el logo
    en oscuro en el menú»: así se ve sobre el fondo blanco del menú.
- **Pie de página:** columnas de enlaces, lema y textos.
- Los enlaces son rutas del sitio que empiezan por «/» (p. ej.
  `/contactanos/`) o direcciones completas `https://…`.

**Empresa y sedes → Datos de la empresa y redes** (o Configuración → Buscadores e imágenes del sitio; es la misma pantalla) tiene tres partes. **Lo que dejes
vacío no rompe nada: el sitio usa el dato de siempre.**

- **Horario de atención:** un tramo por grupo de días con el mismo horario.
  Sale en la página de contacto y en la información que leen los buscadores.
- **Imágenes:**
  - **Logo:** el de la cabecera, el pie y el que leen los buscadores. PNG con
    fondo transparente y letras oscuras, de al menos 520 px de ancho.
  - **Imagen al compartir por defecto:** la que sale al pegar en WhatsApp,
    LinkedIn o Facebook el enlace de una página que no tiene imagen propia.
    Imagen **opaca** (sin transparencia), de **1200 × 630 px**. Si la dejas
    vacía, se usa el logo; pero algunas redes pintan la transparencia del logo
    en negro, así que conviene subirla.
  - **Imagen de la pantalla de acceso:** desde el 2026-11-19 está en
    **Configuración → «Apariencia del panel»**, que solo ve el Administrador
    (la que ya estaba elegida se pasó allí sola).
- **Contacto de la empresa:** teléfono, WhatsApp, correo, dirección, ciudad y
  redes sociales. Salen en el pie, la cabecera, el botón de WhatsApp, la página
  de contacto y la información que leen los buscadores.
  - **Teléfono y WhatsApp:** completos, con indicativo: `+57 317 670 7071`. Si
    dejas el WhatsApp vacío, se usa el teléfono.
  - **Redes:** la dirección completa del perfil, copiada del navegador, con
    `https://`. En el pie salen LinkedIn, X, Facebook, Instagram, TikTok y
    YouTube, en el orden de la lista; las demás solo las leen los buscadores.

### 5.10 Maquinaria pesada nueva: orden de los tipos y foto de la cabecera

La página **Maquinaria pesada nueva** (`/maquinaria-pesada/maquinaria-pesada-nueva/tipos/`)
lleva una tarjeta por tipo de máquina.

- **El orden de las tarjetas** se cambia en **Maquinaria → Categorías de
  maquinaria nueva**, arrastrando cada fila por su asa (los puntos de la
  izquierda). Se guarda al soltarla, sin botón «Guardar». Es también el orden de
  «Maquinaria pesada → Por tipo de máquina» del menú. Si no ves el asa, la lista
  está ordenada por otra columna: quita ese orden. Una categoría nueva se crea al
  final.
- **La foto de la cabecera** se elige en **Configuración → Textos de las páginas índice
  y contacto → Página «Maquinaria pesada nueva» (índice de tipos) → Foto de fondo
  del encabezado**. Mejor una foto de obra horizontal de 1920 px o más, con una
  zona tranquila donde va el título. Vacía, sale la del encabezado de la primera
  marca de repuestos que lo tenga.

### 5.11 Crear una página nueva

Para una página que no es del catálogo ni del blog: una campaña, un aviso, un
texto legal nuevo…

1. **Crear.** **Páginas → Páginas → Crear.** Escribe el **título**: es el
   `<h1>` de la página y el nombre en el panel.
2. **Dirección web** (columna de la derecha). Es lo que va detrás de
   `partequipos.com/`, por ejemplo `campana-filtros-2027`.
   - Solo **minúsculas sin tildes ni ñ, números y guiones**; para una página
     «dentro» de otra, `/` entre tramos (`nosotros/nuestra-historia`). Sin
     espacios y sin `/` al principio ni al final.
   - Si la escribes mal, el panel no guarda y te **propone** una a partir del
     título (por ejemplo, «Campaña Filtros» → `campana-filtros`).
   - **Direcciones reservadas.** No puede empezar por una sección propia de la
     web: `maquinaria-pesada`, `repuestos-maquinaria-pesada-colombia`,
     `lubricantes`, `noticias`, `category`, `buscar`, `api`, `admin`,
     `vista-previa`, `laboratorio`, `.well-known`, `sitemap.xml`,
     `robots.txt`… **Por qué:** esas direcciones ya las sirve otra parte de
     la web, así que tu página nunca se vería (o taparía una sección entera).
   - Tampoco puede ser **el origen de una redirección** (Configuración →
     Redirecciones, «Desde», o una de las fijas del sitio, como `maquinaria`):
     quien la visitara iría a otra página.
   - Ni la de un **artículo del blog** (comparten `partequipos.com/<dirección>/`).
   - Después de publicarla ya no se cambia (§7).
3. **Contenido.**
   - **Entradilla:** un párrafo corto bajo el título.
   - **Contenido:** el texto. Usa los **títulos** del editor (Encabezado 2, 3
     y 4) en orden, sin saltar niveles, porque estructuran la página para
     Google y para los lectores de pantalla. Hay listas, citas, enlaces e
     imágenes (cada imagen con su texto alternativo, §5.5).
   - **Enlaces:** una ruta del sitio que empiece por `/` (`/contactanos/`), un
     ancla (`#horario`) o una dirección `https://`, `mailto:` o `tel:`. El
     panel no guarda un enlace `javascript:` ni `data:`.
   - Pegar desde Word o Google Docs: revisa después títulos, listas y enlaces.
   - Si añades **bloques** (pestaña de bloques), la página se compone con
     ellos y deja de mostrarse el «Contenido».
4. **SEO.** En «Buscadores y redes sociales», el título y la descripción para
   Google y la imagen al compartir (§8). Vacíos, se usan el título y la
   entradilla.
5. **Vista previa.** Pulsa **Guardar borrador** y luego **Ver en el sitio**:
   ves la página tal como quedará. Solo la ves tú (con tu sesión); para los
   visitantes todavía no existe. «Salir de la vista previa», arriba, vuelve a
   lo publicado.
6. **Publicar.** Cuando esté lista, **Publicar**. Desde ese momento está en
   `partequipos.com/<dirección>/` y en el mapa del sitio para Google.
7. **Añadirla al menú** (si hace falta). Una página nueva no sale sola en el
   menú: en **Configuración → Cabecera y menú → Enlaces del menú** (o en el
   **Pie de página**) añade un enlace con su dirección, por ejemplo
   `/campana-filtros-2027/`, y guarda (§5.9).

### 5.11 bis Crear una página con código (HTML y CSS)

Para una página que no encaja en los bloques (una campaña, una jornada de puertas abiertas, una
landing), la página se puede escribir en **HTML y CSS**. Solo pueden hacerlo un **administrador** o
quien tenga el permiso **«Puede usar código»** (Configuración → Usuarios, lo da un administrador). El
resto lo ve de solo lectura.

1. **Crear la página** como en §5.11 (título y dirección web).
2. **Cómo se construye esta página → Código (HTML y CSS).** Aparece «Código de la página» con dos
   editores, **HTML** y **CSS**. Los bloques, el «Contenido» y las «Secciones» se ocultan (siguen
   guardados, pero no se pintan).
3. **Mostrar el título (h1) de la plantilla.** Marcado, la web pinta el título de la página arriba.
   Desmárcalo si tu HTML trae su propia portada: el título sigue en la página para Google y para
   los lectores de pantalla, pero no se ve. En el HTML **no se usa h1** (solo h2 a h6).
4. **Escribe el HTML y el CSS** y pulsa **Guardar borrador.**
   - **Al guardar, la web limpia el código en el servidor**: lo que no está permitido se quita, y
     en **«Lo que se quitó al guardar»** se dice qué y por qué. Lo que se guarda y se publica es lo
     ya limpio.
   - **El CSS solo afecta a esta página**: cada regla se encierra en su contenido; no puede tocar
     la cabecera, el pie ni otra página.
   - Un **CSS con un error de sintaxis** (una llave sin cerrar) no se guarda: el panel dice en qué
     línea está.
5. **Vista previa en vivo** (botón del ojo, arriba): la página con lo que escribes, en **Móvil
   (390)**, **Tablet (768)** y **Escritorio (1440)**. Se actualiza sola mientras escribes.
6. **Comprobación a 390 px.** Debajo de los editores, tras cada guardado, el panel mide la página
   en un teléfono. Si algo se sale por la derecha (barra horizontal), lo dice **antes de
   publicar**, con los elementos culpables. Arréglalo antes de publicar.
7. **Publicar**, como cualquier página. Borradores, versiones, «Programar publicación» y
   «Duplicar» funcionan igual.

**Qué se puede usar**

- **Etiquetas:** `section`, `div`, `article`, `header`, `footer`, `main`, `aside`, `nav`,
  `span`, `p`, `h2`–`h6`, listas (`ul`, `ol`, `li`, `dl`, `dt`, `dd`), `strong`, `em`,
  `b`, `i`, `small`, `br`, `hr`, `blockquote`, `details` y `summary`, enlaces, imágenes
  (`img`, `figure`, `figcaption`, `picture` y `source`) y tablas.
- **Atributos:** `class`, `id`, `alt`, `title`, `href`, `src`, `srcset`, `sizes`, `width`,
  `height`, `loading`, `role`, `aria-*`, y `style` con propiedades de texto, color, márgenes,
  tamaños y rejilla.
- **Enlaces:** `https://`, `mailto:`, `tel:`, una ruta de la web (`/contactanos/`) o un ancla
  (`#horario`). Los externos se abren en la misma pestaña.
- **Imágenes:** solo de **Fotos y archivos**: súbela allí y usa su botón **«Copiar dirección»**.
  Siempre con `alt` (si es decorativa, `alt=""`); una imagen sin `alt` se avisa.
- **CSS:** reglas normales, `@media`, `@supports` y `@keyframes`, y las variables del sitio:
  `var(--color-marca)` (el rojo), `var(--color-texto)`, `var(--color-texto-suave)`,
  `var(--color-fondo-seccion)`, `var(--espacio-seccion)` (hueco entre secciones) y
  `var(--espacio-interno)` (hueco dentro de una sección). Diseña en `px`: desde 1600 px de
  pantalla todo crece en proporción, como el resto de la web. Las animaciones se paran solas con
  «reducir movimiento».

**Qué se quita al guardar:** `script`, `iframe`, `object`, `embed`, formularios propios
(`form`, `input`, `button`), `link`, `meta`, `base`, `<style>` dentro del HTML, `svg`, los
eventos (`onclick`, `onerror`…), los enlaces `javascript:` o `data:`, las imágenes de otras webs;
y en el CSS, `@import`, `@font-face`, los `url()` que no sean de Fotos y archivos,
`position: fixed`, un `z-index` desde 50 (taparía la cabecera) y los selectores `html`, `body` y
`:root`.

**Componentes de la web (etiquetas especiales).** Se escriben en el HTML y la web los cambia por
el componente real:

| Etiqueta                                                     | Qué pinta                                                         | Atributos                                                                                                                                                              |
| ------------------------------------------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<pt-formulario tipo="contacto"></pt-formulario>`            | El formulario de solicitud de siempre (llega a «Solicitudes»)     | `tipo="contacto"` o `id="…"` (para los formularios propios, cuando existan; mientras, el de contacto), `titulo` (para lectores de pantalla), `boton` (texto del botón) |
| `<pt-youtube id="dQw4w9WgXcQ"></pt-youtube>`                 | Un vídeo de YouTube sin cookies, que no carga nada hasta pulsarlo | `id`: los 11 caracteres del vídeo o su enlace; `titulo`                                                                                                                |
| `<pt-boton-whatsapp texto="Escríbenos"></pt-boton-whatsapp>` | El botón de WhatsApp con el número de la empresa                  | `texto` (obligatorio), `mensaje` (el texto con el que se abre el chat)                                                                                                 |

Una etiqueta especial mal escrita o con un atributo que no vale **se quita** y el panel lo avisa.

**El bloque «HTML».** En una página de **bloques**, el bloque **«HTML»** mete un trozo de HTML y CSS
entre los demás, con las mismas reglas y las mismas etiquetas especiales. Su CSS solo afecta a ese
bloque.

**Tres plantillas para copiar** (responsive: probadas a 390, 768, 1440 y 1920 px):

_Texto a dos columnas_ — HTML:

<!-- prettier-ignore -->
```html
<section class="dos-columnas">
  <div>
    <h2>Quiénes somos</h2>
    <p>Más de 25 años acompañando proyectos de construcción, minería e infraestructura en Colombia.</p>
  </div>
  <div>
    <h2>Qué ofrecemos</h2>
    <p>Maquinaria, repuestos, lubricantes y servicio técnico, con asesores en todo el país.</p>
  </div>
</section>
```

CSS:

<!-- prettier-ignore -->
```css
.dos-columnas {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--espacio-interno);
}
@media (max-width: 767px) {
  .dos-columnas {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

_Rejilla de tres tarjetas_ (cambia la dirección de la imagen por una de Fotos y archivos) — HTML:

<!-- prettier-ignore -->
```html
<section class="tarjetas">
  <h2>Nuestros servicios</h2>
  <div class="rejilla">
    <article class="tarjeta">
      <img src="https://sr2s4ngkjzfzpxhi.public.blob.vercel-storage.com/ejemplo-maquina.webp" alt="Excavadora trabajando en obra" width="640" height="400">
      <h3>Venta de maquinaria</h3>
      <p>Equipos nuevos y usados de las mejores marcas.</p>
      <a href="/maquinaria-pesada/">Ver maquinaria</a>
    </article>
    <article class="tarjeta">
      <h3>Repuestos</h3>
      <p>Más de 350 modelos con repuestos disponibles.</p>
      <a href="/repuestos-maquinaria-pesada-colombia/">Ver repuestos</a>
    </article>
    <article class="tarjeta">
      <h3>Servicio técnico</h3>
      <p>Taller y técnicos en campo en todo el país.</p>
      <a href="https://wa.me/573000000000">Escríbenos</a>
    </article>
  </div>
</section>
```

CSS:

<!-- prettier-ignore -->
```css
.rejilla {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--espacio-interno);
}
.tarjeta {
  min-width: 0;
  padding: var(--espacio-interno);
  border: 1px solid #e3e3e3;
  border-radius: 12px;
}
.tarjeta img {
  width: 100%;
  height: auto;
  border-radius: 8px;
}
@media (max-width: 767px) {
  .rejilla {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

_Landing de campaña con formulario, vídeo y WhatsApp_ (desmarca «Mostrar el título» si quieres que
la portada sea la del HTML) — HTML:

<!-- prettier-ignore -->
```html
<section class="portada-campana">
  <p class="antetitulo">Jornada de puertas abiertas</p>
  <h2>Conoce la nueva excavadora en nuestra sede</h2>
  <p>Ven el sábado y prueba el equipo con nuestros técnicos. Cupos limitados.</p>
  <pt-boton-whatsapp texto="Reservar por WhatsApp" mensaje="Hola, quiero reservar un cupo para la jornada."></pt-boton-whatsapp>
</section>
<section class="detalle-campana">
  <div class="columna">
    <h2>Qué vas a ver</h2>
    <ul>
      <li>Demostración en campo</li>
      <li>Asesoría de financiación</li>
      <li>Repuestos y servicio técnico</li>
    </ul>
    <pt-youtube id="dQw4w9WgXcQ" titulo="Vídeo de la jornada"></pt-youtube>
  </div>
  <div class="columna">
    <pt-formulario tipo="contacto" titulo="Inscríbete a la jornada" boton="Quiero mi cupo"></pt-formulario>
  </div>
</section>
```

CSS:

<!-- prettier-ignore -->
```css
.portada-campana {
  padding: var(--espacio-seccion) var(--espacio-interno);
  border-radius: 16px;
  background: #100f0f;
  color: #ffffff;
  text-align: center;
}
.portada-campana h2 {
  color: #ffffff;
}
.antetitulo {
  color: #ff8a8f;
  font-weight: 700;
}
.detalle-campana {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--espacio-interno);
  margin-top: var(--espacio-seccion);
}
.columna {
  min-width: 0;
}
@media (max-width: 1023px) {
  .detalle-campana {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

Y una **tabla** (sin CSS: la web ya le pone bordes y, si no cabe en el teléfono, se desplaza dentro
de su caja):

<!-- prettier-ignore -->
```html
<table>
  <caption>Horario de atención</caption>
  <thead>
    <tr><th scope="col">Día</th><th scope="col">Horario</th></tr>
  </thead>
  <tbody>
    <tr><td>Lunes a viernes</td><td>7:00 a 17:00</td></tr>
    <tr><td>Sábado</td><td>8:00 a 12:00</td></tr>
  </tbody>
</table>
```

### 5.11 ter Página sin la cabecera o sin el pie del sitio

En la columna de la derecha de una página (no en la portada) hay dos casillas, marcadas por
defecto:

- **«Mostrar la cabecera del sitio»**: desmarcada, la página se ve sin el logo ni el menú, como
  una landing de campaña. Siguen el enlace «Saltar al contenido» (para teclado y lectores de
  pantalla) y el botón flotante de WhatsApp.
- **«Mostrar el pie del sitio»**: desmarcada, en lugar del pie queda una línea con © y el enlace a
  la política de tratamiento de datos, que por ley tiene que estar.

Valen en modo Código y en modo Bloques.

### 5.11 quater Widgets interactivos (JavaScript aislado)

Solo los crean el administrador y quien tenga el permiso **«Puede usar JavaScript»** (distinto de
«Puede usar código»; lo da un administrador en Usuarios).

**Qué son.** Piezas con su propio HTML, CSS y JavaScript que corren **aisladas** en un recuadro:
contadores, cuentas atrás, carruseles, calculadoras, animaciones. Se crean al final de la página,
en **«Widgets interactivos»**, con:

- **Nombre**: minúsculas, números y guiones (p. ej. `cuenta-atras`);
- **Título para lectores de pantalla**: qué es, en pocas palabras;
- **HTML**, **CSS** y **JavaScript**;
- **Alto inicial**: el alto mientras carga. Después el recuadro se ajusta solo a su contenido.

**Cómo se colocan.** En el HTML de la página (modo Código o bloque «HTML»):

```html
<pt-widget nombre="cuenta-atras"></pt-widget>
```

o con el bloque **«Widget»** (modo Bloques), escribiendo su nombre. Si no hay ningún widget con
ese nombre, no se pinta nada.

**Lo que NO pueden hacer**, porque el recuadro está aislado:

- cambiar el resto de la página;
- leer la sesión ni las cookies;
- llamar a la web ni a ningún otro sitio;
- abrir ventanas, enviar formularios ni sacar diálogos;
- cargar scripts, fuentes o imágenes de otros sitios. Las imágenes y vídeos, solo de «Fotos y
  archivos»: usa su botón «Copiar dirección».

**Colores y letra.** Dentro del recuadro están los colores del sitio (`var(--color-marca)`,
`var(--color-texto)`, `var(--color-texto-suave)`, `var(--color-fondo-seccion)`…). La letra es la
del sistema: la del sitio no se puede cargar en un recuadro aislado.

**Dos límites que conviene saber:**

- un enlace del widget, o su JavaScript, puede llevar **su propio recuadro** a otra web. Sigue
  aislado, pero el visitante la vería dentro de la página: no enlaces fuera desde un widget;
- en pantallas de más de 1600 px, el resto de la web crece en proporción, pero **el contenido del
  widget no**: diséñalo para que se vea bien a cualquier ancho.

**Accesibilidad.** Lo que se mueve solo necesita un botón de pausa, y los botones tienen que
funcionar con teclado (por ejemplo, un carrusel con «Anterior», «Pausar» y «Siguiente»).

### 5.12 El buscador del sitio: lo que nadie encontró

**Configuración → Búsquedas sin resultado** lista lo que los visitantes buscaron
y no encontraron, de lo más repetido a lo menos. Solo se guarda el texto, nunca
quién buscó.

Si lo que buscaron existe con otro nombre, pulsa **Crear sinónimo** en su fila:

1. **Lo que buscaron** ya viene escrito. Si son varias palabras, deja solo la
   que el buscador no conoce (los sinónimos se aplican palabra a palabra).
2. En **Es lo mismo que**, escribe la palabra que sí usa el catálogo (por
   ejemplo, el nombre de la categoría o de la máquina).
3. **Guardar sinónimo.** El panel prueba antes que con ese sinónimo se
   encuentra algo: si no, no lo guarda y te lo dice.

La búsqueda sale de la lista si ya encuentra resultados (casilla marcada por
defecto). Los sinónimos guardados se ven y se corrigen en **Configuración →
Buscador → Sinónimos propios**. Si lo que buscaron no existe en el sitio, no
hace falta un sinónimo: falta la página o el producto.

## 6. Retirar algo sin borrarlo

| Qué                  | Cómo                         |
| -------------------- | ---------------------------- |
| Equipo usado vendido | Desmarcar «Disponible»       |
| Testimonio           | Desmarcar «Publicado»        |
| Pregunta frecuente   | Desmarcar «Publicada»        |
| Solicitud atendida   | Estado «Atendida»            |
| Cualquier otra cosa  | Pedírselo a un administrador |

## 7. La dirección web

- Es la última parte de la dirección de una página: en
  `…/repuestos-…/caterpillar/excavadora/cat-320d/`, es `cat-320d`. En el
  panel, el campo se llama **«Dirección web»**.
- **Se crea sola** a partir del nombre: minúsculas, sin tildes y con guiones.
- **Después de guardar ya no se puede cambiar**, porque Google ya conoce esa
  dirección. Si tiene una errata, un administrador puede darte el permiso
  «Puede cambiar direcciones web ya publicadas»: la dirección antigua seguirá
  llevando a la nueva (el sitio crea solo una redirección de origen «Cambio de
  dirección web»).
- En las **páginas** (Páginas → Páginas) funciona igual, y puede llevar más
  de un tramo («nosotros/trabaja-con-nosotros»). Tiene sus propias reglas: §5.11.

## 8. Buscadores y redes sociales

Cada ficha con página propia tiene un bloque **«Buscadores y redes
sociales»**. Es opcional. Debajo de los campos verás **cómo saldrá en Google**
mientras escribes, un **contador de caracteres** y **qué se usa si lo dejas
vacío**.

- **Título para buscadores:** lo que sale en azul en Google. Hasta unos 60
  caracteres; Google corta lo que pase. El sitio le añade **« | Partequipos»**
  al final si con ella no pasa de 60 y no la lleva ya (en la portada, nunca):
  no hace falta escribirla. La vista de Google del bloque ya la enseña.
- **Descripción para buscadores:** el texto bajo el título en Google. Entre
  120 y 160 caracteres; a partir de 160 se corta con «…».
- **Imagen al compartir en redes:** la que sale al pegar el enlace en
  WhatsApp, LinkedIn o Facebook. En algunas fichas gana su propia imagen (la
  primera de la galería, el logo o la imagen destacada); el bloque te dice
  cuál. Si la ficha no tiene ninguna, se usa la **imagen al compartir por
  defecto** de «SEO y datos de la empresa» (§5.9).

Si dejas un campo vacío, el sitio usa el nombre o la descripción de la ficha;
el bloque te enseña exactamente qué texto. En las **categorías y marcas de
maquinaria usada** sin descripción, la de Google es una propia del
marketplace («Excavadoras usadas en venta en Colombia: unidades revisadas…»),
no el texto general del sitio.

En las **categorías técnicas** el bloque también está, pero hoy no tienen
página propia en el sitio: lo que escribas se guarda y no sale en Google
hasta que la tengan. El propio bloque lo avisa.

## 9. Mensajes de error frecuentes

| Mensaje (resumido)                                                                           | Qué hacer                                                          |
| -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| «El tipo … es de otra marca»                                                                 | Elige un tipo de la marca seleccionada, o cambia la marca          |
| «Solo caben 4 datos destacados en la ficha…»                                                 | Quita «Destacar» en las filas que sobren (§5.2)                    |
| «La dirección web … ya la usa una página / un artículo»                                      | Cambia la dirección web antes de guardar                           |
| «… no es una imagen JPEG, PNG ni WebP»                                                       | Convierte la imagen y vuelve a subirla                             |
| «… pesa … MB y el máximo es 4 MB»                                                            | Exporta el vídeo con más compresión                                |
| «… pesa … MB y el máximo es 15 MB» (imagen) o «… 30 MB» (PDF)                                | Reduce la imagen o el PDF y vuelve a subirlo                       |
| «Está vacío.», «Es demasiado corto…», «Es una palabra genérica…», «Es el nombre del fichero» | Describe lo que se ve en la imagen (§5.5)                          |
| «El recorte está desactivado»                                                                | Recorta la imagen en tu equipo antes de subirla                    |
| «No se puede publicar sin la autorización de uso marcada»                                    | Marca la autorización (si la tienes firmada) o déjalo sin publicar |
| «Usa una ruta del sitio que empiece por «/»…»                                                | Escribe el enlace como `/contactanos/` o `https://…`               |
| «Escribe el número completo, con indicativo…»                                                | Escribe el teléfono entero: `+57 317 670 7071`                     |
| «Tiene que empezar por https://…»                                                            | Copia la dirección del perfil desde el navegador, con `https://`   |
| «No es una dirección válida…»                                                                | Pega la dirección completa del perfil, no solo el nombre           |
| La dirección web aparece gris y no se puede escribir                                         | Es normal tras crear la ficha: ver §7                              |

Si ves un error que no está aquí, haz una captura con la hora y envíasela al
equipo técnico.
