"use client";

import { useFormFields } from "@payloadcms/ui";
import { useEffect, useState } from "react";

import { avisosVideoTarjeta } from "@/lib/repuestos/videoTarjeta";
import { idsDeSubida } from "@/lib/panel/fotoPequena";

import { Aviso } from "./Aviso";

/**
 * Aviso en vivo bajo «Vídeo de la tarjeta» de una categoría técnica (tanda 27, t6): si el vídeo
 * elegido no es cuadrado o pesa más de 3 MB. El peso sale de «Vídeos» (con la sesión del panel) y
 * las medidas, de los metadatos del propio fichero (Payload no mide los vídeos): se cargan solo
 * los metadatos, no el vídeo. Campo `ui`: no guarda nada ni cambia el esquema.
 */
export default function AvisoVideoTarjeta() {
  const valor = useFormFields(([estado]) => JSON.stringify(estado?.videoTarjeta?.value ?? null));
  const id = idsDeSubida(JSON.parse(valor))[0] ?? null;
  const [avisos, setAvisos] = useState<{ id: number | null; lista: string[] }>({
    id: null,
    lista: [],
  });

  useEffect(() => {
    if (id === null) return;
    const control = new AbortController();
    let video: HTMLVideoElement | null = null;
    fetch(`/api/videos/${id}?depth=0`, { credentials: "include", signal: control.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((doc: { url?: string; filesize?: number } | null) => {
        if (!doc?.url || control.signal.aborted) return;
        const peso = doc.filesize ?? null;
        setAvisos({ id, lista: avisosVideoTarjeta({ peso }) });
        video = document.createElement("video");
        video.preload = "metadata";
        video.muted = true;
        video.onloadedmetadata = () => {
          if (control.signal.aborted || !video) return;
          setAvisos({
            id,
            lista: avisosVideoTarjeta({ ancho: video.videoWidth, alto: video.videoHeight, peso }),
          });
          video.removeAttribute("src");
          video.load();
        };
        video.src = doc.url;
      })
      .catch(() => {});
    return () => {
      control.abort();
      if (video) {
        video.removeAttribute("src");
        video.load();
      }
    };
  }, [id]);

  const lista = avisos.id === id && id !== null ? avisos.lista : [];
  if (lista.length === 0) return null;
  return (
    <Aviso titulo="Revisa el vídeo de la tarjeta." tono="aviso">
      {lista.map((a) => (
        <p key={a}>{a}</p>
      ))}
    </Aviso>
  );
}
