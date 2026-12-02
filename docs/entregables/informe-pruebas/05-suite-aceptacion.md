# 5. Suite de aceptación

La suite recorre con un navegador los flujos que un visitante y un editor hacen de verdad. Corre
contra un despliegue de vista previa, nunca contra el sitio publicado, con una excepción: las
redirecciones, que se miden en el sitio publicado y solo leyendo.

## 5.1 Resultado

| Dato                 | Valor                                                       |
| -------------------- | ----------------------------------------------------------- |
| Fecha                | 2026-12-02                                                  |
| Versión              | `main` en `c61c573b`, en su despliegue de vista previa      |
| Navegador            | Chrome de escritorio                                        |
| Flujos ejecutados    | 24                                                          |
| Pasan                | **23**                                                      |
| Fallan               | 0                                                           |
| No probados          | 1 (W16)                                                     |
| Sin ejecutar todavía | 3, los del panel (P01 a P03): necesitan la cuenta de editor |

## 5.2 Flujos

| Id  | Flujo                                                                                                                                             | Resultado      |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| H01 | Prueba de humo del despliegue: panel, API sin lectura anónima, sitemap y portada                                                                  | Pasa           |
| W01 | La portada carga, con un solo título principal y sin errores de consola                                                                           | Pasa           |
| W02 | El megamenú se abre y se cierra con el teclado, y el foco vuelve a su botón                                                                       | Pasa           |
| W03 | El menú móvil se abre y se cierra a 390 px                                                                                                        | Pasa           |
| W04 | El buscador de la cabecera lleva a una página con resultados                                                                                      | Pasa           |
| W05 | Una búsqueda sin resultados lo dice, ofrece salidas y no se indexa                                                                                | Pasa           |
| W06 | Maquinaria nueva: del índice de tipos a una categoría con sus modelos                                                                             | Pasa           |
| W07 | Maquinaria usada: filtrar por marca da una dirección propia, con la canónica sin filtros y sin indexar; otra forma de escribir el filtro redirige | Pasa           |
| W08 | Maquinaria usada: ordenar y pasar de página                                                                                                       | Pasa           |
| W09 | Ficha de maquinaria nueva: título, fotos, datos estructurados de producto y «Cotizar»                                                             | Pasa           |
| W10 | Ficha de maquinaria usada desde su listado, con datos estructurados de producto                                                                   | Pasa           |
| W11 | Repuestos: de la marca al tipo y al modelo                                                                                                        | Pasa           |
| W12 | Categoría técnica: «Ver productos» abre el listado del grupo y se cierra con Esc                                                                  | Pasa           |
| W13 | «Cotizar» desde una tarjeta abre la ventana con la máquina, y Esc la cierra                                                                       | Pasa           |
| W14 | El formulario avisa de los datos mal escritos y no pierde lo ya escrito                                                                           | Pasa           |
| W15 | Envío del formulario de contacto: confirmación, con el foco en ella                                                                               | Pasa           |
| W16 | El aviso por correo sale hacia el buzón de pruebas                                                                                                | **No probado** |
| W17 | Antispam: el campo trampa no se ve ni se alcanza con el teclado, y un envío instantáneo se rechaza con su aviso                                   | Pasa           |
| W18 | El botón flotante de WhatsApp enlaza al número de la empresa, en otra pestaña                                                                     | Pasa           |
| W19 | «Ver en la tienda» lleva a la tienda, en otra pestaña, y lo avisa                                                                                 | Pasa           |
| W20 | Línea de lubricantes: «Cotizar» abre la ventana con el producto                                                                                   | Pasa           |
| W21 | Blog: del índice a un artículo, con datos estructurados de artículo                                                                               | Pasa           |
| W22 | Una dirección que no existe responde 404 con la página propia                                                                                     | Pasa           |
| W23 | Tres redirecciones 301 en el sitio publicado                                                                                                      | Pasa           |
| P01 | Panel: acceso con la cuenta de editor                                                                                                             | Sin ejecutar   |
| P02 | Panel: crear filas «QA-» y publicarlas y despublicarlas en bloque                                                                                 | Sin ejecutar   |
| P03 | Panel: retirar las filas «QA-» y comprobar que no queda ninguna                                                                                   | Sin ejecutar   |

## 5.3 Lo que no cubre

- **W16, el aviso por correo.** Un script no puede comprobar que el correo sale: la solicitud
  guardada no lo registra. Consta en el registro del despliegue y en el buzón de pruebas. La
  llegada al buzón la tiene que confirmar una persona.
- **Un solo navegador.** Todo se ha ejecutado en Chrome.
- **Un camino por flujo.** Cada flujo recorre un caso (la primera categoría, la primera ficha).
  Que pase no prueba las demás páginas de esa plantilla.
- **Qué prueba que un flujo «pasa».** De los 24, se revisaron a mano los pasos y los adjuntos de
  cinco (W11, W14, W15, W17 y W19). En esa revisión, W17 resultó estar comprobando poco: pasaba
  con solo no ver la confirmación. Se endureció para exigir el aviso de rechazo, y ahora pasa con
  ese aviso como evidencia. Los otros 19 no se han revisado así.

## 5.4 Datos que deja en la vista previa

W15 crea una solicitud de contacto con el nombre «QA- aceptación — borrar» cada vez que se
ejecuta. No se borra sola: se retira desde el panel de la vista previa.

## 5.5 Herramientas

| Herramienta     | Versión                              | Licencia   | Para qué                               |
| --------------- | ------------------------------------ | ---------- | -------------------------------------- |
| playwright-core | 1.63.0                               | Apache-2.0 | Manejar el navegador                   |
| Allure Report   | 3.33.0                               | Apache-2.0 | El informe navegable de los resultados |
| Chrome          | La instalada en el equipo de pruebas | —          | El navegador                           |
| Node.js         | 24                                   | MIT        | Ejecutar la suite                      |

Las dos primeras se descargan al ejecutar; no son dependencias del proyecto. El ejecutor es
propio: corre los flujos uno a uno, con un navegador por flujo, y escribe los resultados en el
formato que Allure lee.

## 5.6 Cómo se ejecuta

```
npm run aceptacion -- <dirección de la vista previa> [ids…]
npm run aceptacion:informe
```

El primero admite uno o varios identificadores (`W04 W05`) o un grupo (`web`, `panel`). El segundo
genera el informe de Allure y un resumen en texto. Los resultados y el informe se guardan fuera
del repositorio, en la carpeta de entregables.
