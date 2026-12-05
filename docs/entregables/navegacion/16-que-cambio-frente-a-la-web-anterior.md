# Qué cambió frente a la web anterior y qué pasa con las direcciones antiguas

<!-- Registro interno: redirecciones fijas en src/lib/redirects/fijos.ts y datos de dirección en CLAUDE.md §10. Las demás redirecciones se guardan en el panel (Configuración → Redirecciones) y no se enumeran aquí. -->

La web nueva conserva la estructura de direcciones de la web anterior: los clientes y buscadores siguen llegando a las mismas páginas. Donde una dirección cambió, la web antigua se redirige a la nueva, así que un enlace guardado o un resultado de Google sigue funcionando.

## Qué se mantiene

- Las direcciones de repuestos (marca → tipo → modelo), las de maquinaria nueva y usada, las de lubricantes y las de los artículos del blog.
- Los textos de los modelos de repuestos, tal como estaban.

## Qué cambió

| Antes                                                                                | Ahora                                                                                                |
| ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Una página intermedia de maquinaria nueva, con dos tarjetas «Por marca» y «Por tipo» | `/maquinaria-pesada/maquinaria-pesada-nueva/` lleva sola a `/…/tipos/`, la página principal de nueva |
| La marca Hitachi                                                                     | Hitachi LANDCROS, también en las direcciones (`…/hitachi-landcros/…`)                                |
| `/maquinaria/`                                                                       | Lleva a `/maquinaria-pesada/`                                                                        |
| Lubricantes con secciones de una sola página                                         | Cada línea de lubricantes tiene su página propia                                                     |
| Trabaja con nosotros, que llevaba a otro portal                                      | Página propia con las vacantes, en `/nosotros/trabaja-con-nosotros/`                                 |

## Qué pasa con una dirección antigua

1. Si la dirección antigua tiene una nueva equivalente, la web lleva al cliente sola (una redirección permanente, o «301»). Buscadores y navegadores aprenden el cambio.
2. Si una dirección ya no existe, el cliente ve la página «no encontrada».
3. Las redirecciones se administran desde el panel, en **Configuración → Redirecciones**.

## Qué debes recordar

- Un enlace viejo casi siempre sigue funcionando.
- Si encuentras un enlace viejo que da error, avisa al equipo para añadirle su redirección.
