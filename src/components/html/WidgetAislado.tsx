"use client";

import { useEffect, useRef, useState } from "react";

import { acotarAlto, altoDeMensaje, SANDBOX_WIDGET } from "@/lib/widgets/aislado";

import estilos from "./widgetAislado.module.css";

/**
 * UN WIDGET CON JAVASCRIPT AISLADO (tanda 28, tarea 2): el iframe con `sandbox="allow-scripts"`
 * (sin `allow-same-origin`) que carga la ruta propia del widget. Cliente solo para escuchar el
 * mensaje del alto: lo acepta si viene de SU iframe, con origen opaco y un número acotado
 * (`altoDeMensaje`). Reglas y capas del aislamiento en `src/lib/widgets/aislado.ts`.
 */
export function WidgetAislado({
  src,
  titulo,
  altoInicial,
}: {
  src: string;
  titulo: string;
  altoInicial: number;
}) {
  const marco = useRef<HTMLIFrameElement>(null);
  const [alto, setAlto] = useState(() => acotarAlto(altoInicial) ?? 320);

  useEffect(() => {
    const alRecibir = (e: MessageEvent) => {
      const nuevo = altoDeMensaje({
        origin: e.origin,
        data: e.data,
        esDeSuIframe: e.source !== null && e.source === marco.current?.contentWindow,
      });
      if (nuevo !== null) setAlto(nuevo);
    };
    window.addEventListener("message", alRecibir);
    return () => window.removeEventListener("message", alRecibir);
  }, []);

  return (
    <iframe
      ref={marco}
      src={src}
      title={titulo}
      sandbox={SANDBOX_WIDGET}
      loading="lazy"
      referrerPolicy="no-referrer"
      className={estilos.widget}
      style={{ height: `${alto}px` }}
    />
  );
}
