# Anexo D. Informe de migración de contenido

Qué contenido del WordPress actual pasó al sitio nuevo, qué no pasó y por qué. Complementa el
apartado 2.8 de `02-resultados.md`, que trae las cifras del cruce.

| Dato                | Valor                                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Estado              | Borrador                                                                                                                             |
| Inventario de base  | `docs/url-map.csv`: 650 direcciones del sitio actual, todas con respuesta 200                                                        |
| Cruce               | 2026-12-02, dominio publicado, despliegue de `575276a4` (`scripts/qa/cruce-publicado.ts`)                                            |
| Comprobado de nuevo | 2026-12-04: las dos direcciones sin página ni redirección y la marca oculta (§D.4, §D.5); la de Dynapac, otra vez tras su corrección |

**Cómo leerlo.** «Migrado» quiere decir que la dirección del sitio actual responde 200 en el sitio
nuevo con su contenido. «Redirigido», que responde 301 y su destino responde 200. El cruce
comprueba direcciones, no compara textos: la fidelidad del contenido de cada colección está en el
documento de su importación, que se cita en cada apartado.

## D.1 Resumen

| Sección     | Direcciones | Migradas (200) | Redirigidas (301) | Sin página ni redirección |
| ----------- | ----------- | -------------- | ----------------- | ------------------------- |
| Repuestos   | 435         | 357            | 78                | 0                         |
| Maquinaria  | 122         | 73             | 47                | 2                         |
| Blog        | 53          | 53             | 0                 | 0                         |
| Corporativo | 34          | 10             | 24                | 0                         |
| Otras       | 6           | 6              | 0                 | 0                         |
| **Total**   | **650**     | **499**        | **149**           | **2**                     |

- **648 de 650** direcciones tienen página o redirección.
- De las 149 redirecciones, **69 son la misma página con otra dirección** (el cambio de «Hitachi» a
  «Hitachi LANDCROS», §D.3). Su contenido sí se migró.
- Las otras **80** son contenido que no se trajo como página: campañas, páginas de «gracias»,
  duplicados, categorías reorganizadas, una marca oculta y fichas sin página propia (§D.4).
- Las **2** sin nada están en §D.5. Una se corrigió el 2026-12-04: desde entonces son **649 de
  650** (74 de maquinaria con página), y solo queda sin nada la página de prueba.

## D.2 Qué se migró

| Contenido                         | Cuánto                                                      | De dónde salió                          | Detalle                                          |
| --------------------------------- | ----------------------------------------------------------- | --------------------------------------- | ------------------------------------------------ |
| Artículos del blog                | 53, con sus imágenes                                        | API pública de WordPress                | `docs/blog-importacion.md`                       |
| Páginas de texto                  | 4 (código de ética, garantías, términos de campaña, datos)  | API pública de WordPress                | `docs/paginas-importacion.md`                    |
| Repuestos: marcas, tipos, modelos | 357 direcciones con página, con textos, fotos y listas      | Exportación XML                         | `docs/repuestos-importacion.md`                  |
| Repuestos: categorías técnicas    | 10 categorías con sus grupos, fotos y productos             | Exportación XML                         | `docs/repuestos-importacion.md` §9               |
| Maquinaria nueva: fichas          | 80 fichas publicadas en WordPress, con galería y PDF        | Exportación XML                         | `docs/fichas-nuevas-importacion.md`              |
| Maquinaria usada: unidades        | 128, con sus fotos. Cada una tiene ahora página propia      | Exportación XML                         | `docs/usados-importacion.md`                     |
| Aditamentos                       | 12 del catálogo nuevo y 4 unidades usadas                   | Exportación XML                         | `docs/aditamentos-importacion.md`                |
| Tarjetas sueltas del catálogo     | Cargadores Case, Ammann, 2 bulldozers usados y 1 aditamento | Exportación XML                         | `docs/catalogo-wp-tal-cual.md`                   |
| Portada y Nosotros                | Textos, 22 imágenes, 8 sedes, 4 vídeos de testimonios       | Exportación XML y la página de contacto | `docs/contenido-real-portada.md`                 |
| Servicio técnico y lubricantes    | Textos, fotos, vídeos y fichas en PDF de los productos      | Exportación XML                         | `docs/diseno/decisiones-servicio-lubricantes.md` |

**Criterio de contenido (decisión del cliente):** se migra todo tal cual, con sus erratas y datos
desactualizados. Las erratas no se corrigen: se le entrega la lista.

**Lo que es nuevo y no viene de WordPress:** una página por cada unidad usada, las páginas generales
por tipo de maquinaria nueva, la página general de lubricantes, el buscador y los filtros de los
listados.

## D.3 Migrado con otra dirección: Hitachi LANDCROS (69)

Por decisión aprobada, la marca pasa a llamarse «Hitachi LANDCROS» también en la dirección. El
contenido es el mismo y cada dirección antigua responde 301 a la nueva.

| Dónde                                            | Direcciones |
| ------------------------------------------------ | ----------- |
| Repuestos: la marca, sus tipos y sus modelos     | 49          |
| Maquinaria nueva: la marca, su tipo y sus fichas | 20          |

De las 20 de maquinaria nueva, las 5 miniexcavadoras redirigen al tipo «Miniexcavadoras» de la
marca y no a su ficha.

## D.4 Qué no se migró como página, y por qué (80)

### Páginas hechas con Elementor (24 redirecciones)

Al clasificar las páginas de WordPress, **36 no se importaron como páginas de texto** porque están
maquetadas con widgets de Elementor (formularios, carruseles, listados) o con la plantilla de
lienzo de las campañas. De esas 36:

- **12 se rehicieron** con las plantillas del sitio nuevo y conservan su dirección: portada,
  Nosotros, Trabaja con nosotros, Contáctanos, Servicio técnico, la marca de lubricantes con sus 4
  líneas, el índice del blog y su archivo de categoría.
- **24 quedaron como redirecciones:**

| Qué eran                                                    | Cuántas | Adónde llevan                                | Por qué                                                                  |
| ----------------------------------------------------------- | ------- | -------------------------------------------- | ------------------------------------------------------------------------ |
| Páginas de «gracias» de formularios                         | 8       | Contáctanos                                  | Los formularios nuevos confirman en la misma página                      |
| Campañas y eventos de «open house», congreso y competencia  | 6       | Índice del blog                              | Campañas terminadas, maquetadas a medida                                 |
| Campaña de una marca y lanzamiento de excavadoras           | 2       | La marca y la categoría de maquinaria nueva  | Campañas terminadas; su producto tiene página                            |
| Portada antigua (`/inicio2025/`)                            | 1       | Portada                                      | Duplicado                                                                |
| Páginas antiguas de repuestos y tienda de repuestos         | 3       | Índice de repuestos                          | Una landing, una página vacía y una de imágenes; las sustituye el índice |
| Listados con filtros (`/excavadoras/`, `/elementor-48399/`) | 2       | Categoría «Excavadoras» y «Otros» de usados  | Los sustituyen los listados nuevos                                       |
| Segunda dirección de lubricantes y del blog                 | 2       | La marca de lubricantes y el índice del blog | Duplicados de una página que sí se migró                                 |

### Repuestos (29 redirecciones)

| Qué eran                            | Cuántas | Adónde llevan                                                                 | Por qué                                                                                  |
| ----------------------------------- | ------- | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Categorías y subcategorías antiguas | 20      | 17 a su categoría técnica; 1 al índice; 1 a Aditamentos; 1 a Servicio técnico | El sitio nuevo tiene 10 categorías técnicas, las de la página de categorías de WordPress |
| Marca Ammann y su tipo              | 2       | Índice de marcas                                                              | Marca oculta a petición del cliente; sigue en el panel, sin borrar                       |
| Marca «PES»                         | 1       | Índice de marcas                                                              | En el sitio actual era una página sin contenido propio (copia de Filtros Donaldson)      |
| Duplicados `-copy`                  | 2       | Su página original                                                            | Borradores publicados por error                                                          |
| Variantes con guion bajo o `-old`   | 4       | Su página original (3) o su tipo (1)                                          | Duplicados antiguos del mismo modelo                                                     |

### Maquinaria (27 redirecciones)

| Qué eran                                                                                  | Cuántas | Adónde llevan                     | Por qué                                                                                                              |
| ----------------------------------------------------------------------------------------- | ------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Fichas de Case (bulldozers, minicargadores, motoniveladoras y retrocargadoras)            | 17      | El tipo de la marca               | No se republican: tras la importación, el cliente ha editado el catálogo en el panel y se mantiene su versión actual |
| Fichas de miniexcavadora Yanmar                                                           | 2       | El tipo de la marca               | No se republican: tras la importación, el cliente ha editado el catálogo en el panel y se mantiene su versión actual |
| Índice de maquinaria nueva                                                                | 1       | Página de tipos                   | Decisión del cliente: sin página intermedia                                                                          |
| «Cargadores» de nueva                                                                     | 1       | El tipo «Cargadores» de Case      | Sin categoría general de cargadores; lleva al tipo de Case                                                           |
| `excavadoras-propuesta2025` y `excavadoras4`                                              | 2       | Su categoría                      | Duplicados                                                                                                           |
| Tipo «Aditamentos» dentro de su marca                                                     | 1       | Categoría «Aditamentos» de usados | Los aditamentos se agrupan en la categoría Aditamentos de usados                                                     |
| Categorías de usados «compactadores», «vibrocompactadores» y la página antigua de «otros» | 3       | «Otros» de usados                 | Usados se organiza en Excavadoras, Aditamentos y «Otros»                                                             |

### Lo que no era una dirección pública

No se migró, a propósito:

- **Borradores y papelera de WordPress:** 19 páginas en borrador, 1 entrada de prueba y 1 página en
  la papelera. No estaban publicadas.
- **Usuarios, comentarios y envíos de formularios:** no se leen ni se copian. Los envíos no vienen
  en la exportación.
- **El número de serie de las unidades usadas:** no se publica en el nombre, la descripción, el
  texto alternativo ni el nombre del fichero.
- **Lo que se decidió no copiar del «tal cual»:** 3 PDF que eran de otro producto, los títulos y
  descripciones para buscadores que nombraban otro modelo y un texto de relleno de la cabecera de
  Servicio técnico.
- **Redirecciones de WordPress:** la exportación no las trae. Si existían en un plugin, no se
  conocen.

## D.5 Sin página ni redirección (2 en el cruce; 1 desde el 2026-12-04)

| Dirección                                                                  | Estado el 2026-12-04 | Qué es                                                                                                                                                                                                                       |
| -------------------------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/maquinaria-pesada/test/`                                                 | 404                  | Página de prueba del sitio actual. No se migra ni se redirige, a propósito                                                                                                                                                   |
| `/maquinaria-pesada/maquinaria-pesada-nueva/marcas/dynapac/compactadores/` | 200                  | Tipo «paraguas» de Dynapac. En el cruce daba 404: su dirección en el sitio publicado era `compactador`. **Corregido y comprobado el 2026-12-04** (anexo E): responde 200, y `…/dynapac/compactador/` responde 301 hacia ella |

## D.6 Límites

- El cruce comprueba que cada dirección responde y adónde lleva. No compara el texto de cada página
  con el de WordPress.
- El inventario de 650 direcciones es un rastreo del sitio actual. Una página sin ningún enlace
  hacia ella puede no estar en él.
- Las cifras de «cuánto» de §D.2 son las de cada importación en su fecha y su entorno. No se han
  vuelto a contar una a una sobre el sitio publicado para este anexo.
- El día del cambio de dominio hay que repetir el cruce sobre el dominio definitivo.
