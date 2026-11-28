"use client";

import { useAuth } from "@payloadcms/ui";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import type { Coleccion } from "@/lib/csvMaquinas/columnas";
import type { Plan } from "@/lib/csvMaquinas/plan";

/**
 * EXPORTAR E IMPORTAR EN CSV las máquinas usadas y nuevas (2026-11-29, tarea 6), sobre la lista de
 * «Máquinas usadas» y «Máquinas nuevas». SOLO PARA EL ADMINISTRADOR (los endpoints lo exigen
 * igual). El CSV lleva datos internos (p. ej. el serial) y no se comparte.
 *
 * Importar siempre SIMULA primero: enseña lo que CREA, lo que CAMBIA («antes → después») y lo que
 * está mal; «Aplicar» solo se activa sin errores y aplica exactamente lo simulado (si el archivo o
 * los datos cambian entre la simulación y la aplicación, el servidor lo rechaza). Al aplicar se
 * descarga el MANIFIESTO: con él se puede deshacer. Nunca borra nada.
 */

type Simulacion = { plan: Plan; huella: string; planHash: string };
type Aplicada = {
  resumen: Plan["resumen"];
  manifiesto: unknown;
};

const NOMBRE: Record<Coleccion, string> = {
  "equipos-usados": "máquinas usadas",
  "equipos-nuevos": "máquinas nuevas",
};

function descargar(nombre: string, texto: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([texto], { type: tipo }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}

async function llamar<T>(
  url: string,
  cuerpo: unknown,
): Promise<{ ok: boolean; cuerpo: T & { mensaje?: string } }> {
  const r = await fetch(url, {
    method: "POST",
    credentials: "include",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(cuerpo),
  });
  const c = (await r
    .json()
    .catch(() => ({ mensaje: `Respuesta inesperada (${r.status}).` }))) as T & {
    mensaje?: string;
  };
  return { ok: r.ok, cuerpo: c };
}

function BarraCsv({ coleccion }: { coleccion: Coleccion }) {
  const { user } = useAuth();
  const params = useSearchParams();
  const [csv, setCsv] = useState<string | null>(null);
  const [sim, setSim] = useState<Simulacion | null>(null);
  const [aplicada, setAplicada] = useState<Aplicada | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  if ((user as { rol?: string } | null)?.rol !== "administrador") return null;

  const base = `/api/${coleccion}/csv`;
  const donde = new URLSearchParams();
  for (const [k, v] of params.entries()) if (k.startsWith("where[")) donde.set(k, v);
  const exportar = `${base}/exportar${donde.size ? `?${donde}` : ""}`;

  async function elegirCsv(archivo: File | undefined) {
    setSim(null);
    setAplicada(null);
    setMensaje(null);
    setCsv(null);
    if (!archivo) return;
    const texto = await archivo.text();
    setCsv(texto);
    setOcupado(true);
    const r = await llamar<Simulacion>(`${base}/simular`, { csv: texto });
    setOcupado(false);
    if (!r.ok) setMensaje(r.cuerpo.mensaje ?? "No se pudo simular.");
    else setSim(r.cuerpo);
  }

  async function aplicar() {
    if (!csv || !sim) return;
    setOcupado(true);
    const r = await llamar<Aplicada>(`${base}/aplicar`, {
      csv,
      huella: sim.huella,
      planHash: sim.planHash,
    });
    setOcupado(false);
    if (!r.ok) {
      setMensaje(r.cuerpo.mensaje ?? "No se pudo aplicar.");
      const m = (r.cuerpo as { manifiesto?: unknown }).manifiesto;
      if (m)
        descargar(`manifiesto-${coleccion}.json`, JSON.stringify(m, null, 2), "application/json");
      return;
    }
    setAplicada(r.cuerpo);
    setSim(null);
    setMensaje(null);
    descargar(
      `manifiesto-${coleccion}.json`,
      JSON.stringify(r.cuerpo.manifiesto, null, 2),
      "application/json",
    );
  }

  async function deshacer(archivo: File | undefined) {
    if (!archivo) return;
    const texto = await archivo.text();
    if (
      !window.confirm(
        "¿Deshacer esa importación? Devuelve los campos a lo que había y deja ocultas las máquinas que creó. No borra nada.",
      )
    )
      return;
    setOcupado(true);
    const r = await llamar<{ restauradas: number; ocultas: number; avisos: string[] }>(
      `${base}/deshacer`,
      { manifiesto: texto },
    );
    setOcupado(false);
    setSim(null);
    setAplicada(null);
    setMensaje(
      r.ok
        ? `Deshecho: ${r.cuerpo.restauradas} máquinas devueltas a lo que tenían, ${r.cuerpo.ocultas} creadas dejadas ocultas.${
            r.cuerpo.avisos.length ? ` Avisos: ${r.cuerpo.avisos.join(" ")}` : ""
          }`
        : (r.cuerpo.mensaje ?? "No se pudo deshacer."),
    );
  }

  const plan = sim?.plan;
  const sinErrores = !!plan && !plan.bloqueado && plan.resumen.crear + plan.resumen.cambiar > 0;

  return (
    <section
      aria-label={`CSV de ${NOMBRE[coleccion]}`}
      style={{
        margin: "0 0 16px",
        padding: 12,
        border: "1px solid var(--theme-elevation-150)",
        borderRadius: 8,
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <strong>CSV de {NOMBRE[coleccion]}</strong>
        <a href={exportar} download className="btn btn--style-primary btn--size-small">
          Exportar CSV
        </a>
        <label className="btn btn--style-secondary btn--size-small" style={{ cursor: "pointer" }}>
          Importar CSV
          <input
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              void elegirCsv(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
        <label className="btn btn--style-pill btn--size-small" style={{ cursor: "pointer" }}>
          Deshacer una importación…
          <input
            type="file"
            accept=".json,application/json"
            hidden
            onChange={(e) => {
              void deshacer(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <p style={{ fontSize: 13, margin: "8px 0 0" }}>
        Solo para el Administrador. El CSV lleva datos internos (como el serial) y no se comparte.
        «Exportar» respeta el filtro de la lista. «Importar» primero SIMULA y enseña qué crea y qué
        cambia; nunca borra nada. Las máquinas nuevas se crean ocultas y sin fotos (se completan a
        mano), salvo que el CSV diga lo contrario. Una celda vacía no cambia el dato; «-» lo vacía.
        Máximo 200 filas.
      </p>

      {ocupado ? <p role="status">Trabajando…</p> : null}
      {mensaje ? (
        <p role="alert" style={{ margin: "8px 0 0" }}>
          {mensaje}
        </p>
      ) : null}

      {plan ? (
        <div style={{ marginTop: 12 }}>
          <p role="status" style={{ fontWeight: 700 }}>
            Simulación: crearía {plan.resumen.crear}, cambiaría {plan.resumen.cambiar}, sin cambio{" "}
            {plan.resumen.igual}
            {plan.errores.length ? ` · ${plan.errores.length} errores: no se puede aplicar` : ""}.
          </p>
          {plan.errores.length ? (
            <ul>
              {plan.errores.map((e, i) => (
                <li key={i} style={{ color: "var(--theme-error-500)" }}>
                  Línea {e.linea}
                  {e.columna ? ` · ${e.columna}` : ""}: {e.mensaje}
                </li>
              ))}
            </ul>
          ) : null}
          <ul>
            {plan.filas
              .filter((f) => f.accion !== "igual")
              .map((f) => (
                <li key={f.linea}>
                  <strong>
                    Línea {f.linea} · {f.accion === "crear" ? "CREA" : "CAMBIA"}: {f.nombre}
                  </strong>
                  {f.accion === "cambiar" ? (
                    <ul>
                      {f.cambios.map((c) => (
                        <li key={c.campo}>
                          {c.etiqueta}: «{c.antes || "—"}» → «{c.despues || "—"}»
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <span> (oculta y sin fotos)</span>
                  )}
                </li>
              ))}
          </ul>
          <button
            type="button"
            className="btn btn--style-primary btn--size-small"
            disabled={!sinErrores || ocupado}
            onClick={() => void aplicar()}
          >
            Aplicar esta importación
          </button>
        </div>
      ) : null}

      {aplicada ? (
        <p role="status" style={{ marginTop: 12 }}>
          Aplicado: creó {aplicada.resumen.crear} y cambió {aplicada.resumen.cambiar}. Se descargó
          el manifiesto (<code>manifiesto-{coleccion}.json</code>): guárdalo, con él se puede
          deshacer. Recarga la lista para verlo.
        </p>
      ) : null}
    </section>
  );
}

export function BarraCsvUsadas() {
  return <BarraCsv coleccion="equipos-usados" />;
}

export function BarraCsvNuevas() {
  return <BarraCsv coleccion="equipos-nuevos" />;
}
