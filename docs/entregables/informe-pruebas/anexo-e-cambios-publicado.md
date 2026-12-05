# Anexo E. Cambios de datos en el sitio publicado del 2026-12-04

Resultado de los tres runbooks que el responsable del proyecto ejecutó en el sitio publicado el
2026-12-04, entre las 19:00 y las 19:10, y la comprobación posterior. Cierran el punto 22 del QA
externo (capítulo 3) y el defecto de la página de Dynapac (capítulo 4 y anexo D).

| Dato   | Valor                                                                                     |
| ------ | ----------------------------------------------------------------------------------------- |
| Estado | Borrador                                                                                  |
| Fuente | El resultado de cada runbook, tal como lo comunicó la dirección técnica tras la ejecución |
| Límite | La salida completa de los scripts no se guarda aquí: el repositorio es público            |

Los tres son cambios o lecturas de **datos**, no de código: no llevan cambio fusionado ni
despliegue.

## E.1 Menú: «Transporte» e «Industrial» (punto 22 del QA externo)

| Qué                   | Resultado                                                                          |
| --------------------- | ---------------------------------------------------------------------------------- |
| Modo                  | Aplicar, con «Industrial» en «quitar del menú»                                     |
| «Transporte»          | Pasa de la portada a `https://partequipos.com/transporte/inicio/`, en otra pestaña |
| «Industrial»          | Oculto en el menú. La fila se conserva en el panel, para cuando tenga destino      |
| Resultado del runbook | Correcto                                                                           |

**Comprobación posterior** (2026-12-04, sitio publicado, petición GET anónima, lectura del HTML de la
búsqueda sin resultados):

```
Transporte -> https://partequipos.com/transporte/inicio/
```

«Industrial» no aparece en esa página (0 veces).

**Sigue abierto para el lanzamiento:** el destino de «Transporte» es una dirección del dominio
actual del cliente. Cuando ese dominio pase a la web nueva hay que revisarlo (capítulo 4, §4.4).

## E.2 Dynapac: la página de compactadores

| Qué                   | Resultado                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------- |
| Modo                  | Simular y, después, aplicar                                                                  |
| Causa del 404         | El tipo «Vibrocompactador» de Dynapac tenía en el sitio publicado la dirección `compactador` |
| Cambio                | La dirección pasa a `compactadores`, la del sitio actual                                     |
| Redirección           | Creada una 301 de `…/dynapac/compactador/` a `…/dynapac/compactadores/`                      |
| Caché                 | Vaciada sin fallos                                                                           |
| Resultado del runbook | Correcto: `/compactadores/` 200 y `/compactador/` 301                                        |

**Comprobación posterior** (2026-12-04, sitio publicado, peticiones GET anónimas; `…` es
`/maquinaria-pesada/maquinaria-pesada-nueva/marcas`):

```
…/dynapac/compactadores/  200
…/dynapac/compactador/    301 -> …/dynapac/compactadores/
```

La página de la marca enlaza a `…/dynapac/compactadores/`.

Con esto, del cruce de la migración (anexo D) solo queda sin página ni redirección la página de
prueba del sitio actual, que no se migra a propósito.

## E.3 Referencias a archivos eliminados (solo lectura)

Comprueba que, al eliminar un archivo del panel (foto, vídeo, PDF, animación o fuente), nada queda
apuntando a él. No escribe nada.

| Qué                                         | Resultado                                       |
| ------------------------------------------- | ----------------------------------------------- |
| Claves foráneas hacia archivos              | 187, todas con vaciado o borrado en cascada     |
| Columnas JSON revisadas (texto enriquecido) | 23                                              |
| Referencias a archivos que ya no existen    | 0                                               |
| Resultado                                   | Nada que corregir. Coincide con la vista previa |

## E.4 Límites

- Las comprobaciones posteriores de E.1 y E.2 leen el HTML y los códigos de respuesta, sin navegador:
  no se ha pulsado el enlace de «Transporte» ni se ha mirado el menú del móvil en esta comprobación.
- E.3 no se puede repetir sin acceso a la base del sitio publicado: el dato es el del runbook.
