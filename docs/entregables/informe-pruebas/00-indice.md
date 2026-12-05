# Informe de pruebas — Partequipos

Documento 3 de los entregables. Sigue la estructura del informe de cierre de pruebas de
ISO/IEC/IEEE 29119-3.

| Dato                 | Valor                           |
| -------------------- | ------------------------------- |
| Estado               | Borrador, pendiente de revisión |
| Versión probada      | `main`, `c61c573b`, 2026-12-02  |
| Última actualización | 2026-12-02                      |

## Capítulos

| N.º | Capítulo                             | Fichero                     | Estado                                                                                                                              |
| --- | ------------------------------------ | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Alcance y versión probada            | `01-alcance.md`             | Escrito                                                                                                                             |
| 2   | Resultados por tipo de prueba        | `02-resultados.md`          | Escrito con lo medido; con axe, Lighthouse y el cruce de la migración; falta la accesibilidad completa                              |
| 3   | QA externo: los 35 puntos            | `03-qa-externo.md`          | 21 puntos con su enunciado original: 15 corregidos y comprobados, 1 cerrado por decisión, 1 abierto en parte; 14 que el PDF no trae |
| 4   | Defectos, riesgos y pendientes       | `04-defectos-riesgos.md`    | Escrito con esta campaña; falta el histórico                                                                                        |
| 5   | Suite de aceptación                  | `05-suite-aceptacion.md`    | 24 flujos ejecutados; 3 del panel sin ejecutar                                                                                      |
| 6   | Prueba con usuarios                  | `06-prueba-con-usuarios.md` | Acta vacía, para rellenar en la sesión                                                                                              |
| 7   | Conclusión y recomendación de salida | `07-conclusion.md`          | Provisional                                                                                                                         |

## Anexo en este repositorio

- **D. Informe de migración de contenido** (`anexo-d-migracion.md`): qué contenido del WordPress se
  migró, qué no y por qué. Borrador.
- **E. Cambios de datos en el sitio publicado del 2026-12-04** (`anexo-e-cambios-publicado.md`): el
  resultado de los tres runbooks ejecutados ese día y su comprobación. Borrador.

## Anexos (fuera de este repositorio)

La evidencia no se guarda aquí: el repositorio es público. Está en la carpeta de entregables del
proyecto.

- **A. Informe de Allure** de la suite de aceptación, con los pasos y una captura por flujo.
- **B. Capturas** de las revisiones del panel con sesión.
- **C. Notas de análisis:** auditoría de dependencias y análisis de `happy-dom`.

## Regla de lectura

Cada cifra lleva su fecha, su versión y su método. Donde dice «No probado», no se ha medido sobre
esta versión: no es un resultado bueno ni malo.
