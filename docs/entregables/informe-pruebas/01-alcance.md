# 1. Alcance y versión probada

> **Borrador.** Los datos de este informe son de la versión de `main` del 2026-12-02. La versión
> que se congele para la entrega la fija dirección; entonces se repiten las mediciones y se
> actualizan las cifras.

## 1.1 Qué se prueba

- **El sitio público:** portada, catálogo de maquinaria nueva y usada, repuestos, lubricantes,
  blog, páginas institucionales, buscador y formularios.
- **El panel de administración** (`/admin`): acceso, listas, fichas, subida de archivos y
  publicación.

Queda fuera: el WordPress actual del cliente, los servicios de terceros (mapas, vídeo incrustado,
analítica) más allá de que la página que los usa cargue, y la carga con muchos visitantes a la vez.

## 1.2 Versión probada

| Dato                    | Valor                                                                                                    |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| Rama y commit           | `main`, `c61c573b`                                                                                       |
| Fecha de las mediciones | 2026-12-02                                                                                               |
| Entorno de pruebas      | Un despliegue de vista previa de ese código, con su propia base de datos y su propio almacén de archivos |
| Sitio publicado         | Solo lectura: nunca se envían formularios ni se escribe nada en él                                       |
| Versiones               | Next.js 16.3.8, Payload 3.90.2, React 19.2.4, Node.js 24                                                 |

## 1.3 Entornos

| Entorno              | Para qué se usa en las pruebas                                               | Qué se puede hacer                              |
| -------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------- |
| Integración continua | Pruebas unitarias, tipos, estilo de código y esquema de la base              | Corre sola en cada cambio                       |
| Vista previa         | Suite de aceptación, revisión del panel con sesión, mediciones con navegador | Leer y escribir datos de prueba, marcados «QA-» |
| Sitio publicado      | Prueba de humo tras cada despliegue, cabeceras, redirecciones                | Solo leer                                       |

## 1.4 Navegadores y dispositivos

| Navegador o dispositivo                                             | Estado              |
| ------------------------------------------------------------------- | ------------------- |
| Chrome de escritorio (la versión instalada en el equipo de pruebas) | Probado             |
| Anchos de pantalla simulados en Chrome (de 390 a 3840 px) y zoom    | Ver el apartado 2.3 |
| Firefox                                                             | No probado          |
| Safari (macOS e iOS)                                                | No probado          |
| Teléfonos y tabletas reales                                         | No probado          |

Probar Firefox y Safari exige instalar sus motores en el equipo de pruebas; está pendiente de
decisión.

## 1.5 Estrategia

Las pruebas van por niveles, de lo más barato y frecuente a lo más caro:

1. **Pruebas unitarias y guardarraíles**, en cada cambio. Los guardarraíles son pruebas que
   fallan cuando alguien olvida algo que no da error por sí solo: una ruta sin sitemap, una
   migración que falta, una consulta que enseñaría una marca oculta.
2. **Esquema de la base de datos**, en cada cambio: que el código y las migraciones coinciden, y
   que todas las migraciones se aplican sobre una base vacía.
3. **Prueba de humo**, tras cada despliegue: las rutas que solo fallan con el sitio ya desplegado.
4. **Suite de aceptación**, a demanda: los flujos que un visitante y un editor hacen de verdad,
   con un navegador, contra la vista previa (capítulo 5).
5. **Mediciones a demanda:** accesibilidad, rendimiento y pantallas (capítulo 2).

Reglas que se aplican en todo el informe:

- **Solo datos medidos.** Cada cifra lleva su fecha, su versión y su método. Lo que no se ha
  medido se escribe «No probado»; no se estima.
- **Se comprueba el efecto, no la respuesta.** Que una operación devuelva «correcto» no prueba
  que haya hecho lo que debía: se mira el resultado (el dato guardado, el fichero servido).
- **Datos de prueba marcados.** Lo que las pruebas crean lleva «QA-» en el nombre y se retira.
