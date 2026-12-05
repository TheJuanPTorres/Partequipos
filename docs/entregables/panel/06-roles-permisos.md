# Roles y permisos reales

<!-- Registro interno: verificado contra src/lib/seguridad/acceso.ts, src/collections/Users.ts, src/lib/panel/menu.ts (SOLO_ADMINISTRADOR), src/globals/*.ts (access). Probado en el preview: PENDIENTE. -->

El panel tiene **dos roles**: **Administrador** y **Editor**. Esta guía dice con exactitud qué puede hacer cada uno, para que sepas qué pedir y a quién.

## Para qué sirve

Si algo «no te deja» o «no aparece», casi siempre es el rol. Aquí lo ves de un vistazo.

## Antes de empezar

Tu rol está en tu perfil. Un administrador lo cambia en **Usuarios**; un editor no puede cambiárselo a sí mismo.

## Qué puede hacer cada rol

| Acción                                                                                                                          | Editor                          | Administrador    |
| ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ---------------- |
| Entrar al panel                                                                                                                 | Sí                              | Sí               |
| Crear y editar contenido (máquinas, modelos, marcas, categorías, artículos, páginas, sedes, testimonios, imágenes, documentos…) | Sí                              | Sí               |
| Editar la cabecera, el pie, los textos de las páginas índice, los datos de la empresa y el SEO                                  | Sí                              | Sí               |
| Ver y atender solicitudes (cambiar su estado, responsable y notas)                                                              | Sí                              | Sí               |
| Descargar las solicitudes en Excel (CSV)                                                                                        | Sí                              | Sí               |
| **Eliminar** cualquier registro                                                                                                 | **No**                          | Sí               |
| **Eliminar** solicitudes                                                                                                        | **No**                          | Sí               |
| Crear usuarios, cambiar roles o contraseñas ajenas                                                                              | **No**                          | Sí               |
| Ver a los demás usuarios                                                                                                        | **No** (solo se ve a sí mismo)  | Sí               |
| Redirecciones, registro de actividad, animaciones, fuentes y apariencia del panel                                               | **No** (ni aparecen en el menú) | Sí               |
| Correo de los formularios (destinatarios y envío de correo)                                                                     | Puede verlo, no cambiarlo       | Sí, por completo |
| Ver la pestaña **Avanzado** de las fichas                                                                                       | **No**                          | Sí               |
| Cambiar la dirección web de algo ya publicado                                                                                   | Solo con permiso especial       | Sí               |
| Usar el modo «Código» de las páginas y el bloque «HTML»                                                                         | Solo con permiso especial       | Sí               |

## Los dos permisos especiales

Un administrador puede conceder a un editor, caso por caso, dos permisos en su ficha de usuario:

- **Puede cambiar direcciones web ya publicadas.** Sirve para corregir erratas. La dirección antigua seguirá llevando a la nueva, pero Google tarda en enterarse. Mira «Direcciones web».
- **Puede usar código.** Permite crear y editar páginas en modo «Código» (HTML y CSS) y el bloque «HTML». Un error de diseño se ve en todo el sitio: se da solo a quien sepa HTML.

Un editor no puede darse estos permisos a sí mismo.

## Por qué el editor no elimina

Eliminar es irreversible y no hay papelera: un modelo eliminado se lleva por delante una dirección web que Google ya conoce. Por eso lo habitual es **ocultar** (desmarcar **Mostrar en la web**), que se puede deshacer. Si de verdad hay que eliminar algo, pídeselo a un administrador.

## Resultado esperado

Sabes si lo que quieres hacer lo puedes hacer tú o hay que pedirlo, y a quién.

## Errores frecuentes

| Qué ves                                              | Por qué pasa                                      | Qué hacer                                                                           |
| ---------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------- |
| No hay botón para eliminar                           | Eres editor                                       | Oculta la ficha con **Mostrar en la web**, o pide la eliminación a un administrador |
| No ves **Redirecciones** ni **Usuarios**             | Son solo para administradores                     | Pídelo a un administrador                                                           |
| El campo **Dirección web** no se deja cambiar        | Ya está publicada y no tienes el permiso especial | Pide el permiso o que lo haga un administrador                                      |
| No ves el modo «Código»                              | No tienes el permiso «Puede usar código»          | Pídelo a un administrador                                                           |
| Cambiaste algo en tu perfil y el **Rol** no se mueve | El rol solo lo cambia un administrador            | Pídelo                                                                              |

## Para saber más

- Una cuenta de editor ve a las demás personas del panel solo en su propio perfil.
- El panel registra quién modificó cada ficha por última vez: lo ves en **Lo último modificado** de la portada.
