"use client";

import { IconArrowDown, IconArrowUp, IconGripVertical } from "@tabler/icons-react";
import { useEffect, useRef, useState, type DragEvent } from "react";

import { mover } from "@/lib/panel/ordenMenu";

import type { GrupoMenu } from "./MenuCliente";

/**
 * EDITOR DEL ORDEN DEL MENÚ (tanda 29 t4). Sustituye a los enlaces del menú mientras se ordena:
 * una lista de grupos, cada uno con sus entradas, que se reordena de dos formas equivalentes:
 *
 * - **Arrastrando** por el asa, con el arrastre nativo del navegador (sin dependencias nuevas,
 *   §2). Un grupo se suelta sobre otro grupo; una entrada, sobre otra de SU grupo.
 * - **Con «Subir» y «Bajar»**, que es la vía de teclado, de lector de pantalla y táctil (el
 *   arrastre nativo no funciona con el dedo). Cada botón dice qué mueve («Subir Blog»), y cada
 *   movimiento se anuncia en una región `aria-live` («Blog, posición 3 de 11»). Los botones no se
 *   desactivan en los extremos (se perdería el foco): no hacen nada y lo anuncian.
 *
 * Cada cambio se guarda al momento (`alCambiar`); «Listo» cierra el editor y devuelve el foco al
 * botón que lo abrió; «Restaurar orden» vuelve al de `menu.ts`.
 */
type Arrastre =
  { tipo: "grupo"; desde: number } | { tipo: "entrada"; grupo: number; desde: number };

export function OrdenarMenu({
  grupos,
  alCambiar,
  alRestaurar,
  alTerminar,
  ordenPropio,
}: {
  grupos: GrupoMenu[];
  alCambiar: (grupos: GrupoMenu[]) => void;
  alRestaurar: () => void;
  alTerminar: () => void;
  ordenPropio: boolean;
}) {
  const [anuncio, setAnuncio] = useState("");
  const [arrastre, setArrastre] = useState<Arrastre | null>(null);
  const [sobre, setSobre] = useState<string | null>(null);
  const titulo = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titulo.current?.focus();
  }, []);

  const moverGrupo = (desde: number, hasta: number) => {
    const nombre = grupos[desde]?.nombre ?? "";
    if (hasta < 0 || hasta >= grupos.length) {
      setAnuncio(`${nombre} ya está ${hasta < 0 ? "el primero" : "el último"}.`);
      return;
    }
    alCambiar(mover(grupos, desde, hasta));
    setAnuncio(`${nombre}, posición ${hasta + 1} de ${grupos.length}.`);
  };

  const moverEntrada = (g: number, desde: number, hasta: number) => {
    const grupo = grupos[g];
    if (!grupo) return;
    const nombre = grupo.entradas[desde]?.label ?? "";
    if (hasta < 0 || hasta >= grupo.entradas.length) {
      setAnuncio(`${nombre} ya está ${hasta < 0 ? "la primera" : "la última"} de ${grupo.nombre}.`);
      return;
    }
    alCambiar(
      grupos.map((x, i) => (i === g ? { ...x, entradas: mover(x.entradas, desde, hasta) } : x)),
    );
    setAnuncio(`${nombre}, posición ${hasta + 1} de ${grupo.entradas.length} en ${grupo.nombre}.`);
  };

  const empezar = (e: DragEvent, a: Arrastre) => {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = "move";
    // Firefox no arrastra sin datos.
    e.dataTransfer.setData("text/plain", "");
    setArrastre(a);
  };
  const acepta = (destino: Arrastre) =>
    !!arrastre &&
    arrastre.tipo === destino.tipo &&
    (arrastre.tipo === "grupo" || (destino.tipo === "entrada" && arrastre.grupo === destino.grupo));
  const encima = (e: DragEvent, destino: Arrastre, clave: string) => {
    if (!acepta(destino)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "move";
    setSobre(clave);
  };
  const soltar = (e: DragEvent, destino: Arrastre) => {
    if (!arrastre || !acepta(destino)) return;
    e.preventDefault();
    e.stopPropagation();
    if (arrastre.tipo === "grupo") moverGrupo(arrastre.desde, destino.desde);
    else if (destino.tipo === "entrada") moverEntrada(destino.grupo, arrastre.desde, destino.desde);
    setArrastre(null);
    setSobre(null);
  };
  const terminarArrastre = () => {
    setArrastre(null);
    setSobre(null);
  };

  const botones = (nombre: string, subir: () => void, bajar: () => void) => (
    <span className="pq-orden-menu__botones">
      <button
        aria-label={`Subir ${nombre}`}
        className="pq-orden-menu__boton"
        onClick={subir}
        title="Subir"
        type="button"
      >
        <IconArrowUp aria-hidden="true" size={16} />
      </button>
      <button
        aria-label={`Bajar ${nombre}`}
        className="pq-orden-menu__boton"
        onClick={bajar}
        title="Bajar"
        type="button"
      >
        <IconArrowDown aria-hidden="true" size={16} />
      </button>
    </span>
  );

  return (
    <section aria-labelledby="pq-orden-menu-titulo" className="pq-orden-menu">
      <h2 className="pq-orden-menu__titulo" id="pq-orden-menu-titulo" ref={titulo} tabIndex={-1}>
        Ordenar el menú
      </h2>
      <p className="pq-orden-menu__ayuda">
        Arrastra por el asa o usa las flechas. El orden se guarda solo para tu usuario.
      </p>
      <ol className="pq-orden-menu__grupos">
        {grupos.map((grupo, i) => {
          const destinoGrupo: Arrastre = { tipo: "grupo", desde: i };
          return (
            <li className="pq-orden-menu__grupo" key={grupo.nombre}>
              <div
                className={[
                  "pq-orden-menu__fila",
                  "pq-orden-menu__fila--grupo",
                  sobre === `g:${grupo.nombre}` && "pq-orden-menu__fila--sobre",
                  arrastre?.tipo === "grupo" &&
                    arrastre.desde === i &&
                    "pq-orden-menu__fila--arrastrando",
                ]
                  .filter(Boolean)
                  .join(" ")}
                draggable
                onDragEnd={terminarArrastre}
                onDragLeave={() => setSobre(null)}
                onDragOver={(e) => encima(e, destinoGrupo, `g:${grupo.nombre}`)}
                onDragStart={(e) => empezar(e, destinoGrupo)}
                onDrop={(e) => soltar(e, destinoGrupo)}
              >
                <IconGripVertical aria-hidden="true" className="pq-orden-menu__asa" size={16} />
                <span className="pq-orden-menu__nombre">{grupo.nombre}</span>
                {botones(
                  grupo.nombre,
                  () => moverGrupo(i, i - 1),
                  () => moverGrupo(i, i + 1),
                )}
              </div>
              <ol aria-label={`Entradas de ${grupo.nombre}`} className="pq-orden-menu__entradas">
                {grupo.entradas.map((entrada, j) => {
                  const destino: Arrastre = { tipo: "entrada", grupo: i, desde: j };
                  return (
                    <li key={entrada.clave}>
                      <div
                        className={[
                          "pq-orden-menu__fila",
                          sobre === `e:${entrada.clave}` && "pq-orden-menu__fila--sobre",
                          arrastre?.tipo === "entrada" &&
                            arrastre.grupo === i &&
                            arrastre.desde === j &&
                            "pq-orden-menu__fila--arrastrando",
                        ]
                          .filter(Boolean)
                          .join(" ")}
                        draggable
                        onDragEnd={terminarArrastre}
                        onDragLeave={() => setSobre(null)}
                        onDragOver={(e) => encima(e, destino, `e:${entrada.clave}`)}
                        onDragStart={(e) => empezar(e, destino)}
                        onDrop={(e) => soltar(e, destino)}
                      >
                        <IconGripVertical
                          aria-hidden="true"
                          className="pq-orden-menu__asa"
                          size={16}
                        />
                        <span className="pq-orden-menu__nombre">{entrada.label}</span>
                        {botones(
                          entrada.label,
                          () => moverEntrada(i, j, j - 1),
                          () => moverEntrada(i, j, j + 1),
                        )}
                      </div>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
      <div className="pq-orden-menu__acciones">
        <button className="pq-orden-menu__listo" onClick={alTerminar} type="button">
          Listo
        </button>
        {/* Siempre visible: si desapareciera al pulsarlo, el foco se perdería. */}
        <button
          className="pq-orden-menu__restaurar"
          onClick={() => {
            if (!ordenPropio) {
              setAnuncio("El menú ya está en el orden por defecto.");
              return;
            }
            alRestaurar();
            setAnuncio("Orden restaurado: el menú vuelve al orden por defecto.");
          }}
          type="button"
        >
          Restaurar orden
        </button>
      </div>
      <p aria-live="polite" className="sr-only" role="status">
        {anuncio}
      </p>
    </section>
  );
}
