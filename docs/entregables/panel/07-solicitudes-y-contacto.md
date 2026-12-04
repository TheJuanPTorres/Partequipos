<!-- ayuda: solicitudes -->

# Solicitudes y contacto: atender los mensajes de los clientes

<!-- Registro interno: verificado contra src/collections/Solicitud.ts, src/lib/solicitudes/seguimiento.ts, src/components/admin/aviso/AvisoSolicitudes.tsx y BarraSolicitudes.tsx. VERIFICAR en pantalla: qué ve un editor en «Responsable» (la lectura de Usuarios le muestra solo su propia cuenta). Probado en el preview: PENDIENTE. -->

Cada vez que un cliente rellena un formulario de la web (contacto, cotización de un equipo o solicitud de un repuesto), llega aquí como una **solicitud**. Esta guía enseña a atenderlas y a dejar constancia.

## Para qué sirve

Cada solicitud es un cliente que quiere comprar. El panel guarda lo que escribió, desde qué página lo hizo y qué estás haciendo tú con él, para que nadie se quede sin respuesta.

## Antes de empezar

- Las solicitudes llegan solas desde la web. **No se crean a mano** desde el panel.
- Contienen **datos personales** (nombre, correo, teléfono). Solo las ve el equipo del panel y no salen nunca a la web. Mira «Datos personales».
- Los editores pueden atenderlas, pero **no eliminarlas**: queda el historial.

## Pasos: atender una solicitud

1. Entra a **Solicitudes y contacto**. También puedes pulsar **Responder mensajes** en **Lo más habitual** de la portada, o el aviso «solicitudes nuevas sin atender».
2. Arriba de la lista, pulsa **Nuevas** para ver solo las que nadie ha atendido. Los botones son **Todas**, **Nuevas**, **Contactadas** y **Cerradas**.
3. Abre una solicitud pulsando su nombre. Lee los datos: quién es, su correo y teléfono, qué quiere («Interesado en»), su **Mensaje** y, si salió de una ficha, el **Equipo o modelo consultado**.
4. Contacta al cliente por tu canal habitual: teléfono, WhatsApp o correo. El panel **no** envía la respuesta por ti.
5. En la barra lateral de la ficha, apunta quién la lleva en **Responsable** y pasa **Estado** a **Contactada**. La **Fecha de contacto** se rellena sola al salir de «Nueva» (puedes corregirla).
6. Escribe en **Notas internas** lo que pasó («le pasé cotización, vuelve a llamar el lunes»). Solo lo ve el equipo.
7. Cuando el asunto esté resuelto, pasa **Estado** a **Cerrada**. Pulsa **Guardar**.

![Lista de Solicitudes con la barra de botones de estado](capturas/panel-solicitudes-1.jpg)

![Ficha de una solicitud](capturas/panel-solicitudes-2.jpg)

## Qué significan los estados

| Estado         | Significa                                                                                   |
| -------------- | ------------------------------------------------------------------------------------------- |
| **Nueva**      | Nadie la ha atendido. Es la única que cuenta como «por atender» en los avisos de la portada |
| **Contactada** | Ya hablaste con el cliente, pero el asunto sigue abierto                                    |
| **Cerrada**    | Resuelta                                                                                    |

## Los tres tipos de solicitud

| Tipo                      | De dónde viene                          |
| ------------------------- | --------------------------------------- |
| **Contacto general**      | El formulario de contacto de la web     |
| **Cotización de equipo**  | El botón de cotizar de una máquina      |
| **Solicitud de repuesto** | El formulario de un modelo de repuestos |

## Descargar a Excel

Pulsa **Descargar Excel (CSV)**, en la barra de arriba. El archivo respeta el filtro que tengas puesto: si filtras por **Nuevas**, descargas solo las nuevas.

## Resultado esperado

La solicitud queda en **Contactada** o **Cerrada**, con su responsable y sus notas, y la portada deja de avisar de ella. Para comprobar de dónde vino, mira el campo **URL de origen** de la ficha, que dice desde qué página de la web se envió.

## Errores frecuentes

| Qué ves                                             | Por qué pasa                                                                                                                 | Qué hacer                                               |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| «Los avisos por correo están apagados»              | El correo de salida no está configurado: las solicitudes llegan aquí, pero no se avisa al equipo ni se responde al visitante | Un administrador lo arregla en **Correo y formularios** |
| No puedes eliminar una solicitud                    | Solo los administradores pueden                                                                                              | Ciérrala: queda el historial                            |
| No ves la solicitud que esperabas                   | Tienes un filtro puesto, por ejemplo **Nuevas**                                                                              | Pulsa **Todas**                                         |
| «Autorizó el tratamiento de datos» sin marcar       | Es anterior al 27 de noviembre de 2026 y no lo registraba                                                                    | Es lo esperado: antes no se guardaba                    |
| No puedes editar «Autorizó el tratamiento de datos» | Es un dato que dejó el cliente al enviar                                                                                     | No se cambia                                            |

## Para saber más

- La ficha guarda también el **Texto que aceptó** el cliente y su fecha (la de la solicitud).
- Si quieres que las solicitudes lleguen a otros correos, mira «Configuración: correo y formularios».
