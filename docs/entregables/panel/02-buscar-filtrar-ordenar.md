# Buscar, filtrar y ordenar una lista

<!-- Registro interno: verificado contra src/lib/panel/listados.ts (columnas y campos de búsqueda), src/components/admin/aviso/BarraSolicitudes.tsx y las traducciones de Payload. Probado en el preview: PENDIENTE. -->

Cada sección del panel empieza por una **lista**: todos los modelos, todas las máquinas usadas, todos los artículos… Aprende a moverte por ella y encontrarás cualquier cosa en segundos.

## Para qué sirve

Con cientos de modelos y decenas de máquinas, no se trata de recorrer la lista con la vista. Se busca, se filtra y se ordena.

## Antes de empezar

- Entra a la sección que quieras, por ejemplo **Repuestos › Modelos**.
- Verás una tabla con una fila por elemento. El nombre de cada fila abre su ficha.

## Buscar por texto

1. Escribe en el cuadro de búsqueda que hay encima de la tabla. Su ayuda dice qué campos mira, por ejemplo **Buscar por Nombre o Código** en los modelos.
2. La lista se reduce sola a lo que coincide.
3. Para volver a verlo todo, borra el texto.

Qué campos mira el buscador en las listas más usadas:

| Lista                | Busca por                              |
| -------------------- | -------------------------------------- |
| Modelos de repuestos | Nombre o Código                        |
| Máquinas nuevas      | Nombre o Código                        |
| Máquinas usadas      | Nombre, Marca o Modelo                 |
| Artículos            | Título o Entradilla                    |
| Solicitudes          | Nombre, Correo, Empresa o Mensaje      |
| Imágenes             | Nombre del archivo o Texto alternativo |

![Lista de Modelos con una búsqueda escrita («320D»)](capturas/panel-buscar-1.jpg)

## Filtrar

1. Pulsa **Filtros**, encima de la tabla.
2. Pulsa **Añadir filtro** y elige el campo, por ejemplo **Marca**.
3. Elige la condición («es igual a», «contiene»…) y el valor.
4. La lista se actualiza. Puedes combinar varios filtros: se aplican todos a la vez.
5. Para quitarlos, pulsa **Limpiar todo**.

La portada del panel y los avisos te llevan a veces a una lista **ya filtrada**, por ejemplo «fichas sin fotos». Es el mismo filtro.

**Solicitudes** tiene además una barra de botones para filtrar por estado de un clic: **Todas**, **Nuevas**, **Contactadas** y **Cerradas**.

![Panel «Filtros» abierto con un filtro de Marca](capturas/panel-buscar-2.jpg)

## Ordenar

- Pulsa el título de una columna para ordenar por ella. Pulsa otra vez para invertir el orden (de la A a la Z o de la Z a la A, del más reciente al más antiguo o al revés).
- La lista de solicitudes sale con lo más nuevo arriba, como una bandeja de entrada.
- En las listas que tienen un **asa** a la izquierda de cada fila (marcas, categorías, sedes, preguntas frecuentes…), el orden lo decides **arrastrando** la fila a su sitio. Ese orden es el que sale en la web. Si la lista está ordenada por otra columna, quita ese orden para ver el del arrastre. Más detalle en «Orden arrastrando».

## Elegir qué columnas ves

1. Pulsa **Columnas**.
2. Marca o desmarca las que quieras ver, y arrástralas para cambiar su orden.
3. El panel recuerda tu elección.

## Moverte entre páginas

Debajo de la tabla hay una paginación. Si no ves un elemento, comprueba en qué página está o búscalo por su nombre.

## Resultado esperado

Llegas a la ficha que buscas escribiendo unas pocas letras, o ves solo el grupo de elementos que querías revisar.

## Errores frecuentes

| Qué ves                       | Por qué pasa                                             | Qué hacer                                   |
| ----------------------------- | -------------------------------------------------------- | ------------------------------------------- |
| «No se encontraron Modelos…»  | La búsqueda o los filtros no coinciden con nada          | Revisa lo escrito, o pulsa **Limpiar todo** |
| Buscas por un campo y no sale | El buscador solo mira los campos de la tabla de arriba   | Búscalo por su nombre o por su código       |
| La lista parece vacía         | Hay un filtro puesto, quizá desde un aviso de la portada | Abre **Filtros** y quita el filtro          |
| No puedes arrastrar filas     | La lista está ordenada por una columna                   | Quita ese orden y vuelve a probar           |

## Para saber más

- El buscador no distingue mayúsculas de minúsculas.
- Si buscas un modelo y no lo encuentras, prueba por su código: el buscador de modelos mira el nombre y el código.
