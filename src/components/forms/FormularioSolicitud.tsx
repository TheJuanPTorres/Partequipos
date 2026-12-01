"use client";

import { IconBrandWhatsapp } from "@tabler/icons-react";
import {
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import { CasillaAutorizacion } from "@/components/forms/CasillaAutorizacion";
import { Campo, claseControl } from "@/components/forms/Campo";
import { Turnstile } from "@/components/forms/Turnstile";
import { enviarEvento } from "@/lib/analitica/navegador";
import { ESTADO_INICIAL } from "@/lib/actions/estadoFormulario";
import { enviarSolicitud } from "@/lib/actions/solicitudes";
import { CAMPO_AUTORIZACION, MENSAJE_AUTORIZACION } from "@/lib/formularios/autorizacionDatos";
import { CAMPO_TIEMPO, CAMPO_TRAMPA } from "@/lib/formularios/camposAntiSpam";
import { CAMPOS_EN_VIVO, errorEnVivo } from "@/lib/formularios/validacionVivo";
import { INTERESES, PERFILES, type TipoSolicitud } from "@/lib/validation/opcionesSolicitud";
import { conMensaje, mensajeWhatsApp } from "@/lib/whatsapp";
import wa from "@/components/whatsapp/botonWhatsapp.module.css";

/**
 * Formulario de solicitud. Sirve a los tres casos (contacto, cotización de
 * equipo y solicitud de repuesto) porque solo cambian el tipo, los textos y la
 * referencia preseleccionada; duplicar el marcado tres veces habría triplicado
 * también los fallos de accesibilidad.
 *
 * Es un Client Component —el único de esta tanda— porque necesita estado de
 * envío y gestión de foco. El resto de la página sigue siendo servidor.
 *
 * SIN PÁGINA DE GRACIAS: la confirmación sustituye al formulario en el sitio.
 * El sitio actual tiene 8 URLs de "gracias" huérfanas (grupo D del mapa de
 * redirects) que no aportan nada y ensucian el índice.
 */

type Referencia = {
  /** Sin `tipo` ni `id` (una unidad usada), la solicitud guarda solo el texto de la referencia. */
  tipo?: "equipos-nuevos" | "modelos-repuesto";
  id?: number;
  /** Texto legible: "Excavadora Hitachi ZX350LC-5B". */
  texto: string;
};

type Props = {
  tipo: TipoSolicitud;
  /** Ruta desde la que se envía; se guarda con la solicitud. */
  origen: string;
  /** Clave del widget de Turnstile; `null` en producción sin claves reales: sin widget. */
  siteKey: string | null;
  /** Teléfono de contacto en formato E.164 para el enlace de WhatsApp. */
  whatsapp?: { href: string; etiqueta: string };
  referencia?: Referencia;
  titulo: string;
  descripcion?: string;
  /** Texto del botón. Cambia según el caso: "Enviar", "Pedir cotización"… */
  textoBoton: string;
  /**
   * Añade las dos preguntas de clasificación opcionales («Estoy interesado
   * en», «Quién soy»). Solo la página de marca de repuestos las usa.
   */
  clasificacion?: boolean;
  /**
   * `plano`: sin tarjeta ni margen propios y con el título solo para lectores
   * de pantalla; la página que lo aloja pone el título visible y el marco.
   * `emergente`: dentro de la ventana de contacto, que pone el título y el marco;
   * el formulario no pinta ningún título.
   */
  variante?: "tarjeta" | "plano" | "emergente";
  /** Etiqueta del campo de mensaje: «Mensaje» por defecto; lubricantes: «¿Qué necesitas?». */
  etiquetaMensaje?: string;
  /**
   * Añade el campo «Ciudad» (opcional; se guarda en la solicitud). Lo usan la
   * página de modelo de repuestos y Lubricantes ENI.
   */
  conCiudad?: boolean;
  /**
   * Texto con el que empieza el mensaje (editable): «¿No encuentras tu modelo?» de las páginas
   * de tipo de repuestos lo abre con la marca y el tipo ya escritos (R4, 2026-10-21).
   */
  mensajeInicial?: string;
  /**
   * Versión corta (ficha de modelo de repuestos, Ronda 12): el mensaje en 3 filas en lugar de 5.
   * Los mismos campos y la misma validación.
   */
  compacto?: boolean;
  /**
   * Las mejoras de la ventana emergente que están encendidas (`F3`, `F4`; `animacionesVentana.ts`).
   * Solo las lee la variante `emergente`.
   */
  animar?: readonly string[];
  /** Cierra la ventana: lo usa el botón de la confirmación animada (F3). */
  alCerrar?: () => void;
};

const OPCIONES = {
  interes: { pregunta: "Estoy interesado en:", opciones: INTERESES },
  perfil: { pregunta: "Quién soy", opciones: PERFILES },
} as const;

export function FormularioSolicitud({
  tipo,
  origen,
  siteKey,
  whatsapp,
  referencia,
  titulo,
  descripcion,
  textoBoton,
  clasificacion: clasificacionPagina = false,
  variante = "tarjeta",
  etiquetaMensaje: etiquetaPagina = "Mensaje",
  conCiudad: conCiudadPagina = false,
  mensajeInicial,
  compacto = false,
  animar = [],
  alCerrar,
}: Props) {
  // El mensaje de WhatsApp lleva el contexto de la página, salvo que quien llama ya haya puesto uno
  // (el producto que se cotiza, el modelo…).
  const whatsappContexto = whatsapp
    ? new URL(whatsapp.href).searchParams.has("text")
      ? whatsapp
      : conMensaje(whatsapp, mensajeWhatsApp(referencia?.texto, titulo, mensajeInicial))
    : undefined;
  /*
   * La VENTANA EMERGENTE lleva siempre «Ciudad» y «¿Qué necesitas?» (dirección,
   * 2026-10-19) y no las preguntas de clasificación del diseño de repuestos:
   * es el mismo formulario corto en cualquier página que la abra.
   */
  const emergente = variante === "emergente";
  const f3 = emergente && animar.includes("F3");
  const f4 = emergente && animar.includes("F4");
  // La piel de Contáctanos (campos en píldora) pinta las etiquetas solo para lectores: lo visible
  // es el placeholder, y la ventana la lleva también.
  const conMarcador = variante === "plano" || emergente;
  const clasificacion = emergente ? false : clasificacionPagina;
  const conCiudad = emergente || conCiudadPagina;
  const etiquetaMensaje =
    emergente && etiquetaPagina === "Mensaje" ? "¿Qué necesitas?" : etiquetaPagina;
  const [estado, accion, enviando] = useActionState(enviarSolicitud, ESTADO_INICIAL);

  // Hora a la que se mostró el formulario (antiSpam.ts: tiempo mínimo). Se pone ya montado, no al
  // generar la página, para que sea la de quien lo ve.
  // Un `input` oculto: su valor es su atributo, así que el restablecimiento del formulario tras un
  // error no lo borra.
  const campoInicio = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (campoInicio.current) campoInicio.current.value = String(Date.now());
  }, []);

  /*
   * VALIDACIÓN EN VIVO (t8): al salir de un campo se avisa de lo evidente, con los textos del
   * servidor. Vale solo para la respuesta actual: con una nueva, manda el servidor. `null` = el
   * campo ya está bien (tapa el error que el servidor puso antes en ese campo).
   */
  const [vivosDe, setVivosDe] = useState<{
    de: typeof estado;
    v: Record<string, string | null>;
  }>({ de: estado, v: {} });
  const vivos = vivosDe.de === estado ? vivosDe.v : {};
  function revisar(e: FormEvent<HTMLFormElement>, soloSiYaMarcado: boolean) {
    const el = e.target as HTMLInputElement | HTMLTextAreaElement;
    const nombre = el.name;
    if (!(CAMPOS_EN_VIVO as readonly string[]).includes(nombre)) return;
    const revisado = errorEnVivo(nombre, el.value);
    const marcado = (vivos[nombre] ?? (estado.errores ?? {})[nombre]) != null;
    // Al escribir solo se retira el aviso cuando ya está bien; el aviso nuevo llega al salir.
    if (soloSiYaMarcado && (!marcado || revisado !== null)) return;
    if (!soloSiYaMarcado && revisado === null && !marcado) return;
    setVivosDe({ de: estado, v: { ...vivos, [nombre]: revisado } });
  }

  /*
   * LA CASILLA DE AUTORIZACIÓN (Ley 1581, 2026-11-27): obligatoria y sin marcar. Al enviar sin ella
   * el formulario NO sale (se avisa junto a la casilla y el foco va a ella); el servidor la exige
   * igual. Al marcarla se retira el aviso.
   */
  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const casilla = e.currentTarget.elements.namedItem(CAMPO_AUTORIZACION);
    if (casilla instanceof HTMLInputElement && !casilla.checked) {
      e.preventDefault();
      setVivosDe({ de: estado, v: { ...vivos, autorizacion: MENSAJE_AUTORIZACION } });
      casilla.focus();
    }
  }
  function alCambiarCasilla(e: ChangeEvent<HTMLInputElement>) {
    if (e.target.checked) setVivosDe({ de: estado, v: { ...vivos, autorizacion: null } });
  }

  const idBase = useId();
  const campo = (n: string) => `${idBase}-${n}`;

  const claseSeccion = variante !== "tarjeta" ? "" : "mt-10 rounded-lg border border-gray-200 p-6";
  const claseTitulo = variante === "plano" ? "sr-only" : "text-xl font-medium text-gray-900";

  const conTitulo = variante !== "emergente";
  const resumenRef = useRef<HTMLDivElement>(null);
  const confirmacionRef = useRef<HTMLDivElement>(null);
  const idTitulo = `${idBase}-titulo`;

  /*
   * FOCO AL TERMINAR. Sin esto, quien navega con teclado o lector de pantalla se
   * queda en el botón y no se entera de si el envío salió bien: el cambio ocurre
   * en otra parte de la página.
   */
  // F4: cada error nuevo reinicia el movimiento de los campos señalados (par/impar: al cambiar el
  // nombre de la animación vuelve a empezar aunque el campo siga marcado).
  const formulario = useRef<HTMLFormElement>(null);
  const vuelta = useRef(0);
  useEffect(() => {
    if (!f4 || estado.estado !== "error" || !formulario.current) return;
    vuelta.current += 1;
    formulario.current.dataset.vuelta = String(vuelta.current % 2);
  }, [estado, f4]);

  // Analítica: el envío con éxito, solo con el tipo de formulario (ningún dato de la persona).
  useEffect(() => {
    if (estado.estado === "ok") enviarEvento("envio_formulario", { formulario: tipo });
  }, [estado, tipo]);

  useEffect(() => {
    if (estado.estado === "ok") confirmacionRef.current?.focus();
    else if (estado.estado === "error") {
      // Foco al PRIMER campo con error (t8); si el fallo no es de un campo (reto, servidor), al resumen.
      const primero = formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      (primero ?? resumenRef.current)?.focus();
    }
  }, [estado]);

  if (estado.estado === "ok") {
    return (
      <section aria-labelledby={conTitulo ? idTitulo : undefined} className={claseSeccion}>
        {conTitulo ? (
          <h2 id={idTitulo} className={claseTitulo}>
            {titulo}
          </h2>
        ) : null}
        <div
          ref={confirmacionRef}
          tabIndex={-1}
          role="status"
          data-confirmacion={f3 ? "animada" : undefined}
          className={
            f3
              ? "mt-4 focus:outline-none"
              : "mt-4 rounded border border-green-700 bg-green-50 p-4 text-green-900 focus:outline-none focus:ring-2 focus:ring-green-700"
          }
        >
          <svg
            viewBox="0 0 52 52"
            aria-hidden="true"
            focusable="false"
            data-check=""
            className={f3 ? "mx-auto mb-3 h-16 w-16" : "mb-2 h-10 w-10"}
          >
            <circle cx="26" cy="26" r="24" fill="none" stroke="currentColor" strokeWidth="3" />
            <path
              d="M15 27l8 8 15-17"
              fill="none"
              stroke="currentColor"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-lg font-medium">¡Recibimos tu solicitud!</p>
          <p className="mt-1 text-sm">{estado.mensaje}</p>
          {whatsapp ? (
            <p className="mt-3 text-sm">
              ¿Es urgente?{" "}
              <a
                href={whatsapp.href}
                className="underline"
                rel="noopener noreferrer"
                target="_blank"
              >
                Escríbenos por WhatsApp al {whatsapp.etiqueta}
              </a>
            </p>
          ) : null}
          {emergente && alCerrar ? (
            <button type="button" onClick={alCerrar} data-cerrar="">
              Cerrar
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  const err: Record<string, string | undefined> = { ...(estado.errores ?? {}) };
  for (const [k, v] of Object.entries(vivos)) err[k] = v ?? undefined;
  // Tras un error, lo que escribió el usuario vuelve como valor por defecto:
  // React restablece el formulario al terminar la acción y, sin esto, lo vaciaría.
  const previo = estado.estado === "error" ? (estado.valores ?? {}) : {};

  const campoNombre = (
    <Campo id={campo("nombre")} etiqueta="Nombre" obligatorio error={err.nombre}>
      {(p) => (
        <input
          {...p}
          name="nombre"
          defaultValue={previo.nombre}
          type="text"
          autoComplete="name"
          placeholder={conMarcador ? "Nombre" : undefined}
          className={claseControl}
        />
      )}
    </Campo>
  );
  const campoCorreo = (
    <Campo id={campo("correo")} etiqueta="Correo" obligatorio error={err.correo}>
      {(p) => (
        <input
          {...p}
          name="correo"
          defaultValue={previo.correo}
          type="email"
          autoComplete="email"
          placeholder={conMarcador ? "Correo electrónico" : undefined}
          className={claseControl}
        />
      )}
    </Campo>
  );
  const campoTelefono = (
    <Campo
      id={campo("telefono")}
      etiqueta="Teléfono"
      error={err.telefono}
      // En la ventana emergente, sin ayuda (dirección, 2026-10-19); en las páginas, se queda.
      ayuda={variante === "emergente" ? undefined : "Con indicativo si es fijo."}
    >
      {(p) => (
        <input
          {...p}
          name="telefono"
          defaultValue={previo.telefono}
          type="tel"
          autoComplete="tel"
          placeholder={conMarcador ? "Teléfono" : undefined}
          className={claseControl}
        />
      )}
    </Campo>
  );
  const campoEmpresa = (
    <Campo id={campo("empresa")} etiqueta="Empresa" error={err.empresa}>
      {(p) => (
        <input
          {...p}
          name="empresa"
          defaultValue={previo.empresa}
          type="text"
          autoComplete="organization"
          placeholder={conMarcador ? "Empresa" : undefined}
          className={claseControl}
        />
      )}
    </Campo>
  );

  const campoCiudad = (
    <Campo id={campo("ciudad")} etiqueta="Ciudad" error={err.ciudad}>
      {(p) => (
        <input
          {...p}
          name="ciudad"
          defaultValue={previo.ciudad}
          type="text"
          autoComplete="address-level2"
          placeholder={conMarcador ? "Ciudad" : undefined}
          className={claseControl}
        />
      )}
    </Campo>
  );

  return (
    <section aria-labelledby={conTitulo ? idTitulo : undefined} className={claseSeccion}>
      {conTitulo ? (
        <h2 id={idTitulo} className={claseTitulo}>
          {titulo}
        </h2>
      ) : null}
      {descripcion ? <p className="mt-2 text-sm text-gray-600">{descripcion}</p> : null}

      {referencia ? (
        <p className="mt-3 rounded bg-gray-50 px-3 py-2 text-sm text-gray-700">
          Consulta sobre: <strong className="font-medium">{referencia.texto}</strong>
        </p>
      ) : null}

      {/*
       * Resumen de error, enfocable. Es lo primero que oye un lector de pantalla
       * tras un envío fallido; los errores de cada campo van además junto a él.
       */}
      {estado.estado === "error" ? (
        <div
          ref={resumenRef}
          tabIndex={-1}
          role="alert"
          // F4: con errores en los campos, el resumen solo se anuncia (cada mensaje ya está bajo su
          // campo); si fue otro fallo (reto, servidor), se ve como siempre.
          className={
            f4 && Object.keys(err).length > 0
              ? "sr-only"
              : "mt-4 rounded border border-red-700 bg-red-50 p-4 text-sm text-red-900 focus:outline-none focus:ring-2 focus:ring-red-700"
          }
        >
          {estado.mensaje}
        </div>
      ) : null}

      <form
        ref={formulario}
        action={accion}
        className="mt-6 space-y-4"
        noValidate
        onSubmit={alEnviar}
        onBlur={(e) => revisar(e, false)}
        onInput={(e) => revisar(e, true)}
      >
        {/* Campos que no toca el usuario. El servidor los valida igual. */}
        <input type="hidden" name="tipo" value={tipo} />
        <input type="hidden" name="origen" value={origen} />
        <input ref={campoInicio} type="hidden" name={CAMPO_TIEMPO} defaultValue="" />
        {/* Campo trampa: fuera de pantalla y del teclado; una persona no lo rellena, un robot sí. */}
        <div
          aria-hidden="true"
          style={{ position: "absolute", left: "-10000px", height: 0, overflow: "hidden" }}
        >
          <label>
            No rellenar este campo
            <input
              type="text"
              name={CAMPO_TRAMPA}
              tabIndex={-1}
              autoComplete="off"
              defaultValue=""
            />
          </label>
        </div>
        {referencia ? (
          <>
            {referencia.tipo && referencia.id !== undefined ? (
              <>
                <input type="hidden" name="referenciaTipo" value={referencia.tipo} />
                <input type="hidden" name="referenciaId" value={referencia.id} />
              </>
            ) : null}
            <input type="hidden" name="referenciaTexto" value={referencia.texto} />
          </>
        ) : null}

        {/* Mientras se envía, los campos se bloquean (sin perder lo escrito): `inert`, no `disabled`. */}
        <div className="space-y-4" inert={enviando} aria-busy={enviando}>
          {clasificacion
            ? (["interes", "perfil"] as const).map((nombre) => (
                <fieldset key={nombre}>
                  <legend className="block text-sm font-medium text-gray-900">
                    {OPCIONES[nombre].pregunta}
                    <span className="ml-1 font-normal text-texto-suave">(opcional)</span>
                  </legend>
                  <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                    {OPCIONES[nombre].opciones.map((o) => (
                      <label
                        key={o.valor}
                        className="flex items-center gap-2 text-sm text-gray-800"
                      >
                        <input
                          type="radio"
                          name={nombre}
                          value={o.valor}
                          defaultChecked={previo[nombre] === o.valor}
                        />
                        {o.etiqueta}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))
            : null}

          {conCiudad && !clasificacion ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {campoNombre}
              {campoTelefono}
              {campoCorreo}
              {campoCiudad}
            </div>
          ) : clasificacion ? (
            // Orden del diseño de ux-9: nombre y teléfono en una fila, el correo debajo.
            // Sin «Empresa»: ahí es una opción de «Quién soy».
            <div className="grid gap-4 sm:grid-cols-2">
              {campoNombre}
              {campoTelefono}
              <div className="sm:col-span-2">{campoCorreo}</div>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {campoNombre}
              {campoCorreo}
              {campoTelefono}
              {campoEmpresa}
            </div>
          )}

          <Campo id={campo("mensaje")} etiqueta={etiquetaMensaje} obligatorio error={err.mensaje}>
            {(p) => (
              <textarea
                {...p}
                name="mensaje"
                rows={compacto ? 3 : 5}
                defaultValue={previo.mensaje ?? mensajeInicial}
                placeholder={conMarcador ? etiquetaMensaje : undefined}
                className={claseControl}
              />
            )}
          </Campo>

          {/* Obligatoria y sin marcar, antes del botón de enviar. */}
          <CasillaAutorizacion
            id={campo("autorizacion")}
            error={err.autorizacion}
            defaultChecked={previo.autorizacion === "on"}
            alCambiar={alCambiarCasilla}
          />

          {/*
           * Cada respuesta del servidor reinicia el reto: el token es de un solo
           * uso. Sin clave (producción sin claves reales) no se pinta: un widget
           * con la clave de prueba sería una protección falsa (§10.11).
           */}
          {siteKey ? <Turnstile siteKey={siteKey} reinicio={estado} /> : null}
        </div>

        <div
          className={
            // En las páginas, en móvil, «Enviar» y WhatsApp a todo el ancho, uno debajo del otro.
            emergente
              ? "flex flex-wrap items-center gap-4 pt-2"
              : "flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4"
          }
        >
          {/*
           * DOBLE ENVÍO: el botón se deshabilita mientras la acción está en
           * vuelo. `useActionState` además encola las llamadas, así que un
           * segundo clic no dispara una segunda escritura.
           */}
          <button
            type="submit"
            data-evita-flotante=""
            disabled={enviando}
            data-enviando={f3 && enviando ? "" : undefined}
            className={`${emergente ? "" : "w-full sm:w-auto "}rounded bg-gray-900 px-5 py-2.5 font-medium text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-400`}
          >
            {enviando ? "Enviando…" : textoBoton}
          </button>

          {/* Se anuncia el envío en curso a quien no ve el botón cambiar. */}
          <span aria-live="polite" className="sr-only">
            {enviando ? "Enviando la solicitud" : ""}
          </span>

          {whatsappContexto ? (
            // Botón de WhatsApp con el icono (negro y verde al pasar, estilo común `botonWhatsapp`, 2026-11-17): en la VENTANA desde el 2026-10-25 (#351) y en los formularios
            // de página desde el 2026-10-27. Pestaña nueva, con el contexto de la página en el
            // mensaje. Fuera de la ventana el aspecto lo dan estas clases (y la piel de Contáctanos
            // el radio); en la ventana manda `ventanaFormulario.module.css`.
            <a
              href={whatsappContexto.href}
              data-whatsapp-boton=""
              data-evita-flotante=""
              rel="noopener noreferrer"
              target="_blank"
              className={
                emergente
                  ? wa.botonWhatsapp
                  : `inline-flex w-full items-center justify-center gap-2 rounded px-5 py-2.5 font-medium no-underline focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#0a6e37] sm:w-auto ${wa.botonWhatsapp}`
              }
            >
              <IconBrandWhatsapp aria-hidden="true" focusable="false" stroke={2} size={20} />
              Escríbenos por WhatsApp
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          ) : null}
        </div>

        <p className="pt-2 text-xs text-gray-600">
          Los campos marcados con <span aria-hidden="true">*</span> son obligatorios. Usaremos tus
          datos únicamente para responder esta solicitud.
        </p>
      </form>
    </section>
  );
}
