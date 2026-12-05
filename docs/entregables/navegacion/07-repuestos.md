# Repuestos

<!-- Registro interno: rutas de src/lib/routes.ts; ejemplos leídos del sitio publicado el 2026-12-03 (Caterpillar 320D existe). -->

Repuestos es la zona con más páginas de la web. Hay dos maneras de llegar a un repuesto: **por marca** (marca → tipo de equipo → modelo) o **por categoría técnica** (por ejemplo Tren de Rodaje o Filtración). Se entra por **Repuestos** en el menú.

## La página principal

`/repuestos-maquinaria-pesada-colombia/` ofrece las dos entradas: **Repuestos por marca** y **Categorías técnicas**.

[[lado-a-lado: capturas/nav-07-1-escritorio.jpg | capturas/nav-07-1-movil.jpg | Repuestos: las dos entradas, en escritorio y en el móvil]]

## Camino 1: por marca, tipo y modelo

1. **Marcas.** `…/repuestos-maquinaria-pesada-marcas/` lista las marcas: Case Construction, Caterpillar, Bobcat, Doosan, Hitachi LANDCROS, Hyundai, Kobelco, Komatsu, Link Belt, Liugong, Okada, Volvo y Yanmar.
2. **Una marca.** Por ejemplo Caterpillar. Muestra «Repuestos según tipo de máquina»: Bulldozer, Cargador Frontal, Excavadora, Minicargador, Motoniveladora y Retrocargadora. Abajo, el contacto sobre repuestos de la marca, testimonios y las sedes.
3. **Un tipo.** Por ejemplo Excavadora. Lista los «Modelos de Excavadora Caterpillar» y una caja **¿No encuentras tu modelo?** por si el cliente no lo ve.
4. **Un modelo.** Por ejemplo la «Excavadora Caterpillar 320D».

[[lado-a-lado: capturas/nav-07-2-escritorio.jpg | capturas/nav-07-2-movil.jpg | Los modelos de excavadora Caterpillar, en escritorio y en el móvil]]

### La página de un modelo

Es la que ve el cliente que busca repuestos para su máquina. Tiene:

1. El título del modelo (por ejemplo «Excavadora 320D») y su foto.
2. **Repuestos disponibles para…** (el nombre del modelo): las categorías de repuestos de ese modelo. Si la tienda en línea tiene la página, hay un botón con el icono de carrito (**Ver en la tienda**).
3. **Otros modelos de Excavadora Caterpillar**, para saltar a modelos parecidos.
4. El formulario de cotización de repuestos y el botón **Escríbenos por WhatsApp**, que abre WhatsApp con el modelo ya escrito en el mensaje.

[[lado-a-lado: capturas/nav-07-3-escritorio.jpg | capturas/nav-07-3-movil.jpg | La página de un modelo de repuestos, en escritorio y en el móvil]]

## Camino 2: por categoría técnica

`…/categoria-repuestos-para-maquinaria-pesada/` muestra las categorías como baldosas con foto: Tren de Rodaje, Filtración, Lubricantes, Baldes y Herramienta de Corte, Llantas y Rines, Misceláneos, Componentes Mayores, Repuestos Motor Diesel, Transmisión e Hidráulicos. Algunas categorías tienen páginas dentro, como **Filtros Donaldson** dentro de Filtración.

Una categoría, por ejemplo **Tren de Rodaje**, muestra tarjetas por grupo («Zapatas», «Cadena», «Aro dentado»…). Cada tarjeta tiene:

- **Cotizar:** abre la ventana del formulario con el grupo ya escrito.
- **Ver productos:** abre un panel que sube desde abajo con la lista de productos del grupo.
- **Ver en la tienda:** abre la tienda en otra pestaña, si ese grupo tiene enlace.

[[lado-a-lado: capturas/nav-07-4-escritorio.jpg | capturas/nav-07-4-movil.jpg | Una categoría técnica de repuestos, en escritorio y en el móvil]]

## Qué debes recordar

- Para un cliente con su máquina: marca → tipo → modelo.
- Para un cliente que sabe qué pieza quiere: categoría técnica.
- Si el modelo no está, la página del tipo tiene la caja **¿No encuentras tu modelo?**.
