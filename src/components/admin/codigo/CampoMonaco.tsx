"use client";

import { loader } from "@monaco-editor/react";
import { CodeField, JSONField, ShimmerEffect } from "@payloadcms/ui";
import { type ComponentProps, useEffect, useState } from "react";

import { RUTA_MONACO } from "@/lib/panel/monaco";

/*
 * LOS CAMPOS `code` Y `json` DEL PANEL CON MONACO DESDE NUESTRO ORIGEN (2026-12-02).
 *
 * POR QUÉ NO BASTA CON `loader.config`. `@payloadcms/ui` 3.90 lleva DENTRO de un chunk de su
 * cliente (`dist/exports/client/chunk-*.js`) su propia copia de `@monaco-editor/loader`, con
 * `paths.vs` del CDN escrito en ella. Configurar el `@monaco-editor/react` del proyecto no la
 * toca: el campo de Payload seguía pidiendo `cdn.jsdelivr.net` y la CSP lo bloqueaba (pasada de C
 * sobre el #648, 2026-12-02).
 *
 * LO QUE SÍ RESPETA ESA COPIA: al iniciarse, si `window.monaco.editor` ya existe, lo usa y no pide
 * nada. Así que este componente, que sustituye al `Field` de cada campo `code` y `json`:
 *   1. carga Monaco con NUESTRO cargador, apuntado a `RUTA_MONACO` (mismo origen); al cargar,
 *      `editor.main` deja `window.monaco`;
 *   2. mientras tanto pinta el brillo de carga de Payload;
 *   3. después pinta el campo de Payload tal cual (`CodeField` o `JSONField`), que encuentra
 *      `window.monaco` y no va al CDN.
 * Lo vigila `src/lib/panel/monaco.test.ts`.
 */

let cargando: Promise<unknown> | null = null;

/** Carga Monaco una sola vez por pestaña, desde nuestro origen. */
export function cargarMonacoLocal(): Promise<unknown> {
  if (!cargando) {
    loader.config({ paths: { vs: RUTA_MONACO } });
    cargando = loader.init().catch((e: unknown) => {
      cargando = null;
      throw e;
    });
  }
  return cargando;
}

function useMonacoListo(): "cargando" | "listo" | "error" {
  // Siempre «cargando» al principio, también en el servidor: así no hay diferencia de hidratación.
  // Si Monaco ya estaba cargado, `cargarMonacoLocal` resuelve enseguida.
  const [estado, setEstado] = useState<"cargando" | "listo" | "error">("cargando");
  useEffect(() => {
    if (estado !== "cargando") return;
    let vivo = true;
    cargarMonacoLocal().then(
      () => vivo && setEstado("listo"),
      (e: unknown) => {
        console.error("[panel] No se pudo cargar el editor de código (Monaco):", e);
        if (vivo) setEstado("error");
      },
    );
    return () => {
      vivo = false;
    };
  }, [estado]);
  return estado;
}

function Aviso() {
  return (
    <p role="alert" className="field-description">
      No se pudo cargar el editor de código. Recarga la página; si sigue, avisa al administrador.
    </p>
  );
}

/** `Field` de los campos `code`. */
export function CampoCodigo(props: ComponentProps<typeof CodeField>) {
  const estado = useMonacoListo();
  if (estado === "listo") return <CodeField {...props} />;
  if (estado === "error") return <Aviso />;
  return <ShimmerEffect height="120px" />;
}

/** `Field` de los campos `json`. */
export function CampoJson(props: ComponentProps<typeof JSONField>) {
  const estado = useMonacoListo();
  if (estado === "listo") return <JSONField {...props} />;
  if (estado === "error") return <Aviso />;
  return <ShimmerEffect height="120px" />;
}
