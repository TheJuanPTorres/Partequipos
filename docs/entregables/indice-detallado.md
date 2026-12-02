# Entregables al cliente: índice detallado

Tres documentos, con fuente única en Markdown (`docs/entregables/`) y salida en PDF y Word. Todo se regenera con un comando. Responsables: D (documentos 1 y 2), A (documento 3).

## Documento 1. Manual de navegación (comercial y gerencia)

1. Qué es este manual y cómo leerlo
2. Mapa del sitio (diagrama)
3. La cabecera y el megamenú
4. Portada
5. Maquinaria nueva (tipos, categorías, marcas, ficha)
6. Maquinaria usada (categorías, marcas, ficha, categoría vacía)
7. Repuestos: por marca, tipo, modelo y categoría técnica
8. Lubricantes y sus líneas
9. Servicio técnico
10. Blog
11. Páginas institucionales y contacto (Nosotros, Trabaja con nosotros)
12. El buscador
13. Las formas de cotizar: ventana, WhatsApp, formularios
14. Los botones de tienda y el pie
15. Rutas típicas de un cliente (por ejemplo, «busco repuestos para mi CAT 320D»)
16. Qué cambió frente a la web anterior y qué pasa con las direcciones antiguas
17. Glosario

Cada sección lleva captura de escritorio y de móvil.

## Documento 2. Manual de usuario del panel (Diátaxis)

**Primeros pasos**

1. Entrar, la portada del panel y los avisos
2. Buscar, filtrar y ordenar
3. Borrador, publicar y programar
4. Vista previa, versiones y restaurar
5. Duplicar, acciones en bloque y «Ver en el sitio»
6. Roles y permisos reales

**Guías de tarea, por sección** (cada una: para qué sirve, antes de empezar, pasos con captura, resultado y cómo comprobarlo en la web, errores frecuentes) 7. Solicitudes y contacto 8. Portada 9. Maquinaria nueva y usada 10. Repuestos (**el capítulo de muestra es «Añadir un modelo»**) 11. Lubricantes 12. Servicio técnico 13. Blog 14. Páginas: bloques; código, editor visual y formularios cuando estén fusionados 15. Empresa y sedes 16. Fotos y archivos: vista previa y «Dónde se usa» 17. Configuración: menú, pie, textos de índice, buscador y sinónimos, correo y formularios, SEO, redirecciones, usuarios, registro de actividad

**Referencia** 18. Tabla de todos los campos de cada lista (etiqueta, ayuda, obligatorio), generada desde la configuración de Payload

**Explicaciones cortas** 19. Ocultar en vez de borrar · 20. Direcciones web · 21. Orden arrastrando · 22. Imágenes: formatos y tamaños · 23. SEO básico · 24. Datos personales (Ley 1581)

**Al final** 25. Solución de problemas («no veo mi modelo en la web»…) · 26. Glosario · 27. A quién acudir

## Documento 3. Informe de pruebas (lo redacta A con la misma plantilla)

Alcance, entorno y versiones, método, resultados por área, pruebas automáticas y manuales, rendimiento, accesibilidad, seguridad, incidencias y su estado, conclusiones.

## Cómo se garantiza que dicen la verdad

- Cada procedimiento se ejecuta en el preview y lleva «Probado el AAAA-MM-DD, versión <commit>».
- Las capturas las hace un script contra el preview, con recuadros y números dibujados y solo con filas de prueba (QA-). El verificador las revisa una a una.
- La CI falla si un menú, una etiqueta de campo o un botón citados ya no existe en el código (lista generada desde la configuración de Payload).
