# Mapa del sitio

<!-- Registro interno: direcciones verificadas en src/lib/routes.ts y contra el sitio publicado el 2026-12-03. -->

Este capítulo te da la vista de pájaro: todas las zonas de la web y cómo cuelgan unas de otras. Úsalo como índice: cada zona tiene su capítulo.

## El mapa

```
Portada  /
├── Maquinaria Pesada  /maquinaria-pesada/
│   ├── Maquinaria pesada nueva  …/maquinaria-pesada-nueva/tipos/
│   │   ├── Por tipo de máquina (Excavadora, Retrocargadora…)
│   │   └── Por marca  …/maquinaria-pesada-nueva/marcas/
│   │       └── Tipo → Ficha del equipo
│   ├── Maquinaria pesada usada  …/maquinaria-pesada-usada/
│   │   ├── Excavadora · Aditamentos · Otros (categorías)
│   │   └── Ficha de cada unidad
│   └── Aditamentos para maquinaria pesada
├── Repuestos  /repuestos-maquinaria-pesada-colombia/
│   ├── Repuestos por marca
│   │   └── Marca → Tipo de equipo → Modelo
│   └── Repuestos por categoría técnica
├── Lubricantes  /lubricantes/
│   └── Lubricantes Eni → sus líneas
├── Servicio Técnico  /servicio-tecnico/
├── Blog  /noticias/
├── Nosotros  /nosotros/
│   └── Trabaja con nosotros
├── Contáctanos  /contactanos/
└── Buscar  /buscar/
```

## Qué hay en cada zona

| Zona                  | Para qué sirve                                                       | Capítulo |
| --------------------- | -------------------------------------------------------------------- | -------- |
| Portada               | Entrada al sitio: destacados, marcas, sedes y testimonios            | 4        |
| Maquinaria nueva      | Catálogo de equipos nuevos, por tipo y por marca                     | 5        |
| Maquinaria usada      | Unidades usadas disponibles, con filtros                             | 6        |
| Repuestos             | Repuestos por marca, tipo y modelo, y por categoría técnica          | 7        |
| Lubricantes           | Líneas de lubricantes y sus productos                                | 8        |
| Servicio técnico      | Taller, posventa y solicitud de servicio                             | 9        |
| Blog                  | Artículos y noticias                                                 | 10       |
| Nosotros y contacto   | La empresa, las vacantes, los datos de contacto y las sedes          | 11       |
| Buscador              | Encuentra una máquina, un repuesto o una página escribiendo su nombre | 12       |

## Piezas que están en todas las páginas

- **La cabecera**, arriba, con el menú, el buscador y **Contáctanos** (capítulo 3).
- **El botón de WhatsApp**, abajo a la derecha (capítulo 13).
- **El pie**, abajo, con los enlaces de la empresa, el teléfono y el correo (capítulo 14).

## Cómo se forman las direcciones

Las direcciones de la web son largas pero siguen un orden. Por ejemplo, la página de repuestos de la «Excavadora Caterpillar 320D» cuelga así:

1. `/repuestos-maquinaria-pesada-colombia/` (Repuestos)
2. `…/repuestos-maquinaria-pesada-marcas/` (marcas)
3. `…/repuestos-para-maquinaria-pesada-caterpillar/` (la marca Caterpillar)
4. `…/repuestos-para-maquinaria-pesada-excavadora-caterpillar/` (el tipo Excavadora)
5. `…/repuestos-excavadora-caterpillar-320d` (el modelo 320D)

Cada paso se parece a una miga de pan: si quitas el último trozo, subes un nivel.

[[lado-a-lado: capturas/nav-02-1-escritorio.png | capturas/nav-02-1-movil.png | Portada de la web, en escritorio y en el móvil]]
