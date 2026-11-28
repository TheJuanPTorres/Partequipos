"use client";

import { useActionState, useEffect, useId, useRef, useState, type FormEvent } from "react";

import { CasillaAutorizacion } from "@/components/forms/CasillaAutorizacion";
import estilosCasilla from "@/components/forms/casillaAutorizacion.module.css";
import { Campo, claseControl } from "@/components/forms/Campo";
import { Turnstile } from "@/components/forms/Turnstile";
import { enviarFormularioPublico } from "@/lib/actions/formulariosPublicos";
import { enviarEvento } from "@/lib/analitica/navegador";
import { CAMPO_AUTORIZACION } from "@/lib/formularios/autorizacionDatos";
import { CAMPO_TIEMPO, CAMPO_TRAMPA } from "@/lib/formularios/camposAntiSpam";
import { ESTADO_PUBLICO_INICIAL, type EstadoPublico } from "@/lib/formulariosPublicos/estado";
import {
  CAMPO_FORMULARIO,
  CAMPO_TERMINOS,
  nombreDeCampo,
  type CampoDef,
  type FormularioDef,
} from "@/lib/formulariosPublicos/tipos";
import { validarRespuesta } from "@/lib/formulariosPublicos/validar";

/**
 * EL FORMULARIO DEL CONSTRUCTOR, pintado (2026-11-27, tarea 7): los campos que se definieron en el
 * panel («Formularios») con el MISMO aspecto y la misma experiencia que `FormularioSolicitud`:
 * campos con su etiqueta, «*» u «(opcional)», ayuda y aviso junto a cada campo (anunciado), foco al
 * primero con error, campos bloqueados (`inert`) mientras se envía, botón que evita el WhatsApp
 * flotante, y la confirmación con el icono de la solicitud.
 *
 * Es un componente de CLIENTE que recibe la definición ya resuelta (`FormularioDef`, serializable),
 * así que lo puede usar cualquier página o pieza (el bloque «Formulario del constructor» y Puck,
 * tarea 8) sin saber de dónde viene: `FormularioConstructor` (servidor) la busca por id o dirección.
 *
 * Validación en el navegador con LA MISMA función que el servidor (`validarRespuesta`): cortesía,
 * no seguridad; el servidor la repite contra la definición guardada y rechaza todo campo que no
 * exista. La casilla de tratamiento de datos va SIEMPRE, antes del botón, y no depende de la
 * definición; los términos van solo si el formulario los pide.
 */

type Props = {
  formulario: FormularioDef;
  /** Ruta de la página desde la que se envía; se guarda con la respuesta. */
  origen: string;
  /** Clave de Turnstile; `null` en producción sin claves reales: sin widget. */
  siteKey: string | null;
  /** `plano`: sin tarjeta ni margen propios, con el título solo para lectores (lo pone la página). */
  variante?: "tarjeta" | "plano";
};

export function FormularioPublico({ formulario, origen, siteKey, variante = "plano" }: Props) {
  const [estado, accion, enviando] = useActionState<EstadoPublico, FormData>(
    enviarFormularioPublico,
    ESTADO_PUBLICO_INICIAL,
  );

  // Hora a la que se mostró el formulario (tiempo mínimo): se pone ya montado.
  const campoInicio = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (campoInicio.current) campoInicio.current.value = String(Date.now());
  }, []);

  // Errores del navegador (válidos solo para la respuesta actual del servidor).
  const [localesDe, setLocalesDe] = useState<{ de: EstadoPublico; e: Record<string, string> }>({
    de: estado,
    e: {},
  });
  const locales = localesDe.de === estado ? localesDe.e : {};

  const idBase = useId();
  const id = (n: string) => `${idBase}-${n}`;
  const idTitulo = id("titulo");
  const formRef = useRef<HTMLFormElement>(null);
  const resumenRef = useRef<HTMLDivElement>(null);
  const confirmacionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (estado.estado === "ok") {
      enviarEvento("envio_formulario", { formulario: "constructor" });
      confirmacionRef.current?.focus();
    } else if (estado.estado === "error") {
      const primero = formRef.current?.querySelector<HTMLElement>(
        '[aria-invalid="true"], [data-invalido="true"]',
      );
      (primero ?? resumenRef.current)?.focus();
    }
  }, [estado]);

  const err: Record<string, string | undefined> = { ...(estado.errores ?? {}), ...locales };
  const previo = estado.estado === "error" ? (estado.valores ?? {}) : {};

  /** Valida en el navegador con la función del servidor; si falla, no sale y el foco va al primero. */
  function alEnviar(e: FormEvent<HTMLFormElement>) {
    const r = validarRespuesta(formulario, new FormData(e.currentTarget));
    if (r.ok) {
      setLocalesDe({ de: estado, e: {} });
      return;
    }
    e.preventDefault();
    setLocalesDe({ de: estado, e: r.errores });
    // El foco, en el siguiente cuadro: los avisos tienen que haberse pintado (`aria-invalid`).
    requestAnimationFrame(() =>
      formRef.current
        ?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido="true"]')
        ?.focus(),
    );
  }

  /** Al corregir un campo se retira su aviso (el servidor lo vuelve a juzgar al enviar). */
  function alEscribir(e: FormEvent<HTMLFormElement>) {
    const nombre = (e.target as HTMLInputElement).name;
    if (!nombre || !(nombre in locales)) return;
    setLocalesDe({
      de: estado,
      e: Object.fromEntries(Object.entries(locales).filter(([k]) => k !== nombre)),
    });
  }

  const claseSeccion = variante === "tarjeta" ? "mt-10 rounded-lg border border-gray-200 p-6" : "";
  const claseTitulo = variante === "plano" ? "sr-only" : "text-xl font-medium text-gray-900";

  if (estado.estado === "ok") {
    return (
      <section aria-labelledby={idTitulo} className={claseSeccion}>
        <h2 id={idTitulo} className={claseTitulo}>
          {formulario.titulo}
        </h2>
        <div
          ref={confirmacionRef}
          tabIndex={-1}
          role="status"
          className="mt-4 rounded border border-green-700 bg-green-50 p-4 text-green-900 focus:outline-none focus:ring-2 focus:ring-green-700"
        >
          <svg
            viewBox="0 0 52 52"
            aria-hidden="true"
            focusable="false"
            data-check=""
            className="mb-2 h-10 w-10"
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
          <p className="text-lg font-medium">¡Recibimos tu información!</p>
          <p className="mt-1 text-sm">{estado.mensaje}</p>
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby={idTitulo} className={claseSeccion}>
      <h2 id={idTitulo} className={claseTitulo}>
        {formulario.titulo}
      </h2>
      {formulario.descripcion ? (
        <p className="mt-2 text-sm text-gray-600">{formulario.descripcion}</p>
      ) : null}

      {estado.estado === "error" ? (
        <div
          ref={resumenRef}
          tabIndex={-1}
          role="alert"
          className="mt-4 rounded border border-red-700 bg-red-50 p-4 text-sm text-red-900 focus:outline-none focus:ring-2 focus:ring-red-700"
        >
          {estado.errores?.[CAMPO_FORMULARIO] ?? estado.mensaje}
        </div>
      ) : null}

      <form
        ref={formRef}
        action={accion}
        className="mt-6 space-y-4"
        noValidate
        onSubmit={alEnviar}
        onInput={alEscribir}
        onChange={alEscribir}
      >
        <input type="hidden" name={CAMPO_FORMULARIO} value={String(formulario.id)} />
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

        {/* Mientras se envía, los campos se bloquean (sin perder lo escrito): `inert`, no `disabled`. */}
        <div className="space-y-4" inert={enviando} aria-busy={enviando}>
          <div className="grid gap-4 sm:grid-cols-2">
            {formulario.campos.map((c) => (
              <div key={c.clave} className={c.ancho === "medio" ? "" : "sm:col-span-2"}>
                <CampoDefinido
                  c={c}
                  idCampo={id(c.clave)}
                  error={err[nombreDeCampo(c.clave)]}
                  previo={previo[nombreDeCampo(c.clave)]}
                />
              </div>
            ))}
          </div>

          {/* Términos y condiciones: solo si el formulario los pide. */}
          {formulario.terminos ? (
            <section data-campo="" data-autorizacion="" className={estilosCasilla.casilla}>
              <label htmlFor={id(CAMPO_TERMINOS)}>
                <input
                  id={id(CAMPO_TERMINOS)}
                  name={CAMPO_TERMINOS}
                  type="checkbox"
                  required
                  aria-required="true"
                  defaultChecked={previo[CAMPO_TERMINOS] === "on"}
                  aria-invalid={err[CAMPO_TERMINOS] ? true : undefined}
                  aria-describedby={err[CAMPO_TERMINOS] ? id(`${CAMPO_TERMINOS}-error`) : undefined}
                />
                <span>
                  {formulario.terminos.enlace ? (
                    <a href={formulario.terminos.enlace} target="_blank" rel="noopener">
                      {formulario.terminos.texto}
                      <span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  ) : (
                    formulario.terminos.texto
                  )}
                  . <span className={estilosCasilla.asterisco}>*</span>
                  <span className="sr-only">(obligatorio)</span>
                </span>
              </label>
              {err[CAMPO_TERMINOS] ? (
                <p
                  id={id(`${CAMPO_TERMINOS}-error`)}
                  role="alert"
                  data-error=""
                  className={estilosCasilla.error}
                >
                  {err[CAMPO_TERMINOS]}
                </p>
              ) : null}
            </section>
          ) : null}

          {/* Obligatoria, fija (la añade el código) y sin marcar: antes del botón de enviar. */}
          <CasillaAutorizacion
            id={id(CAMPO_AUTORIZACION)}
            error={err[CAMPO_AUTORIZACION]}
            defaultChecked={previo[CAMPO_AUTORIZACION] === "on"}
          />

          {siteKey ? <Turnstile siteKey={siteKey} reinicio={estado} /> : null}
        </div>

        <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
          <button
            type="submit"
            data-evita-flotante=""
            disabled={enviando}
            className="w-full rounded bg-gray-900 px-5 py-2.5 font-medium text-white hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-gray-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-gray-400 sm:w-auto"
          >
            {enviando ? "Enviando…" : formulario.textoBoton}
          </button>
          <span aria-live="polite" className="sr-only">
            {enviando ? "Enviando el formulario" : ""}
          </span>
        </div>

        <p className="pt-2 text-xs text-gray-600">
          Los campos marcados con <span aria-hidden="true">*</span> son obligatorios. Usaremos tus
          datos únicamente para responder a esta solicitud.
        </p>
      </form>
    </section>
  );
}

/** Un campo definido en el panel, con el control que le toca según su tipo. */
function CampoDefinido({
  c,
  idCampo,
  error,
  previo,
}: {
  c: CampoDef;
  idCampo: string;
  error?: string;
  previo?: string;
}) {
  const name = nombreDeCampo(c.clave);

  // Elegir una opción (radios) y sí/no: un grupo con su leyenda.
  if (c.tipo === "opciones" || c.tipo === "si-no") {
    const opciones =
      c.tipo === "si-no"
        ? [
            { valor: "si", etiqueta: "Sí" },
            { valor: "no", etiqueta: "No" },
          ]
        : c.opciones;
    const idError = `${idCampo}-error`;
    const idAyuda = `${idCampo}-ayuda`;
    return (
      <fieldset
        data-campo=""
        aria-describedby={
          [c.ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(" ") || undefined
        }
      >
        <legend className="block text-sm font-medium text-gray-900">
          {c.etiqueta}
          {c.obligatorio ? (
            <span className="text-red-700">
              {" *"}
              <span className="sr-only">(obligatorio)</span>
            </span>
          ) : (
            <span className="ml-1 font-normal text-gray-500">(opcional)</span>
          )}
        </legend>
        {c.ayuda ? (
          <p id={idAyuda} className="mt-1 text-xs text-gray-500">
            {c.ayuda}
          </p>
        ) : null}
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
          {opciones.map((o, i) => (
            <label key={o.valor} className="flex min-h-8 items-center gap-2 text-sm text-gray-800">
              <input
                type="radio"
                name={name}
                value={o.valor}
                defaultChecked={previo === o.valor}
                required={c.obligatorio && i === 0 ? true : undefined}
                data-invalido={error && i === 0 ? "true" : undefined}
                data-evita-flotante=""
                className="h-5 w-5"
              />
              {o.etiqueta}
            </label>
          ))}
        </div>
        {error ? (
          <p id={idError} role="alert" data-error="" className="mt-1 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </fieldset>
    );
  }

  // Una casilla suelta («Quiero recibir novedades»).
  if (c.tipo === "casilla") {
    const idError = `${idCampo}-error`;
    return (
      <div data-campo="">
        <label className="flex min-h-8 items-start gap-2 text-sm text-gray-900" htmlFor={idCampo}>
          <input
            id={idCampo}
            type="checkbox"
            name={name}
            defaultChecked={previo === "on"}
            required={c.obligatorio || undefined}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? idError : undefined}
            data-evita-flotante=""
            className="mt-0.5 h-5 w-5"
          />
          <span>
            {c.etiqueta}
            {c.obligatorio ? (
              <span className="text-red-700">
                {" *"}
                <span className="sr-only">(obligatorio)</span>
              </span>
            ) : null}
          </span>
        </label>
        {c.ayuda ? <p className="mt-1 text-xs text-gray-500">{c.ayuda}</p> : null}
        {error ? (
          <p id={idError} role="alert" data-error="" className="mt-1 text-sm text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <Campo
      id={idCampo}
      etiqueta={c.etiqueta}
      obligatorio={c.obligatorio}
      ayuda={c.ayuda || undefined}
      error={error}
    >
      {(p) => {
        if (c.tipo === "area") {
          return (
            <textarea {...p} name={name} rows={4} defaultValue={previo} className={claseControl} />
          );
        }
        if (c.tipo === "lista") {
          return (
            <select {...p} name={name} defaultValue={previo ?? ""} className={claseControl}>
              <option value="">Elige una opción</option>
              {c.opciones.map((o) => (
                <option key={o.valor} value={o.valor}>
                  {o.etiqueta}
                </option>
              ))}
            </select>
          );
        }
        const [type, autoComplete, inputMode] =
          c.tipo === "correo"
            ? (["email", "email", undefined] as const)
            : c.tipo === "telefono"
              ? (["tel", "tel", undefined] as const)
              : c.tipo === "numero"
                ? (["text", "off", "decimal"] as const)
                : (["text", "off", undefined] as const);
        return (
          <input
            {...p}
            name={name}
            type={type}
            autoComplete={autoComplete}
            inputMode={inputMode}
            defaultValue={previo}
            className={claseControl}
          />
        );
      }}
    </Campo>
  );
}
