import {
  ERROR_GENERICO,
  ERROR_LIMITE,
  ERROR_RAPIDO,
  ERROR_TURNSTILE,
  ERROR_VALIDACION,
} from "@/lib/actions/procesarSolicitud";
import { revisarTiempo, trampaRellena } from "@/lib/formularios/antiSpam";
import { TEXTO_AUTORIZACION } from "@/lib/formularios/autorizacionDatos";

import { valoresParaReintentoPublico, type EstadoPublico } from "./estado";
import { CAMPO_FORMULARIO, type FormularioDef } from "./tipos";
import { validarRespuesta, type ValorGuardado } from "./validar";

/**
 * LA DECISIÓN DEL ENVÍO de un formulario del constructor, sin red ni base (como
 * `procesarSolicitud`): campo trampa, tiempo mínimo, límite por IP, la definición del formulario,
 * la validación de CADA campo, Turnstile y guardar. Vive fuera de la acción («use server») para
 * probarla sin Next ni Payload.
 */

export type RespuestaAGuardar = {
  formularioId: FormularioDef["id"];
  formularioTitulo: string;
  valores: ValorGuardado[];
  /** `null`: el formulario no pide términos. */
  terminos: boolean | null;
  terminosTexto: string | null;
  autorizacionTexto: string;
  origen: string | null;
};

export type DependenciasPublicas = {
  /** La definición del formulario (publicado) o `null` si no existe o no está activo. */
  cargarFormulario: (id: string) => Promise<FormularioDef | null>;
  verificar: (token: string | undefined, ip?: string) => Promise<boolean>;
  guardar: (respuesta: RespuestaAGuardar) => Promise<void>;
  registrarError: (error: unknown) => void;
  ip?: string;
  permitirIp?: (ip: string | undefined) => boolean;
  ahora?: number;
};

export const ERROR_SIN_FORMULARIO =
  "Este formulario ya no está disponible. Recarga la página o escríbenos por WhatsApp.";

export async function procesarFormularioPublico(
  datos: FormData,
  deps: DependenciasPublicas,
): Promise<EstadoPublico> {
  const valores = valoresParaReintentoPublico(datos);
  const exito = (mensaje: string): EstadoPublico => ({ estado: "ok", mensaje });

  // 0. Anti-spam, antes de cualquier trabajo: trampa (se responde «enviado» sin guardar),
  // tiempo mínimo (sin la hora no se rechaza: sin JavaScript no existe) y límite por IP.
  if (trampaRellena(datos)) return exito("Recibimos tu información. Gracias.");
  if (revisarTiempo(datos, deps.ahora) === "muy-rapido") {
    return { estado: "error", mensaje: ERROR_RAPIDO, valores };
  }
  if (deps.permitirIp && !deps.permitirIp(deps.ip)) {
    return { estado: "error", mensaje: ERROR_LIMITE, valores };
  }

  // 1. La definición. El id viene del formulario, pero NADA de lo que cuenta sale de él: los
  // campos, las opciones y los límites son los de la definición guardada.
  const id = datos.get(CAMPO_FORMULARIO);
  const def = typeof id === "string" && id.length < 40 ? await deps.cargarFormulario(id) : null;
  if (!def) return { estado: "error", mensaje: ERROR_SIN_FORMULARIO, valores };

  // 2. Validación de cada campo contra la definición.
  const r = validarRespuesta(def, datos);
  if (!r.ok) {
    return { estado: "error", mensaje: ERROR_VALIDACION, errores: r.errores, valores };
  }

  // 3. Captcha, antes de escribir nada.
  const token = datos.get("cf-turnstile-response");
  const humano = await deps.verificar(typeof token === "string" ? token : undefined, deps.ip);
  if (!humano) return { estado: "error", mensaje: ERROR_TURNSTILE, valores };

  // 4. Persistencia.
  try {
    await deps.guardar({
      formularioId: def.id,
      formularioTitulo: def.titulo,
      valores: r.valores,
      terminos: r.terminos,
      terminosTexto: def.terminos ? def.terminos.texto : null,
      autorizacionTexto: TEXTO_AUTORIZACION,
      origen:
        typeof datos.get("origen") === "string" ? String(datos.get("origen")).slice(0, 500) : null,
    });
  } catch (error) {
    deps.registrarError(error);
    return { estado: "error", mensaje: ERROR_GENERICO, valores };
  }
  return exito(def.mensajeExito);
}
