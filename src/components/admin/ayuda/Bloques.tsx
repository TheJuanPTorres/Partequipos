import Link from "next/link";
import { Fragment } from "react";

import { idDeCapitulo, rutaDeAyuda } from "@/lib/ayuda/manual";
import type { Bloque, Linea } from "@/lib/ayuda/markdown";

/**
 * Pinta los bloques del manual con React (nada de HTML crudo). Los enlaces a otro capítulo
 * (`10-repuestos….md#ancla`) van a su página de la Ayuda; los de fuera, en otra pestaña; las
 * capturas (fuera del repositorio) dejan su texto alternativo como pie.
 */
function destino(href: string, adminRoute: string): { href: string; fuera: boolean } {
  if (/^https?:\/\//.test(href)) return { href, fuera: true };
  const capitulo = /^(?:\.\.?\/)?(?:[\w-]+\/)*([\w-]+)\.md(?:#([\w-]+))?$/.exec(href);
  if (capitulo) {
    return {
      href: rutaDeAyuda(adminRoute, idDeCapitulo(`${capitulo[1]}.md`), capitulo[2]),
      fuera: false,
    };
  }
  if (href.startsWith("#")) return { href, fuera: false };
  return { href, fuera: !href.startsWith("/") };
}

function EnLinea({ lineas, adminRoute }: { lineas: Linea[]; adminRoute: string }) {
  return (
    <>
      {lineas.map((l, i) => {
        switch (l.tipo) {
          case "texto":
            return <Fragment key={i}>{l.texto}</Fragment>;
          case "codigo":
            return <code key={i}>{l.texto}</code>;
          case "negrita":
            return (
              <strong key={i}>
                <EnLinea adminRoute={adminRoute} lineas={l.hijos} />
              </strong>
            );
          case "cursiva":
            return (
              <em key={i}>
                <EnLinea adminRoute={adminRoute} lineas={l.hijos} />
              </em>
            );
          case "enlace": {
            const d = destino(l.href, adminRoute);
            const hijos = <EnLinea adminRoute={adminRoute} lineas={l.hijos} />;
            return d.fuera ? (
              <a href={d.href} key={i} rel="noopener noreferrer" target="_blank">
                {hijos}
              </a>
            ) : (
              <Link href={d.href} key={i} prefetch={false}>
                {hijos}
              </Link>
            );
          }
        }
      })}
    </>
  );
}

export function Bloques({ bloques, adminRoute }: { bloques: Bloque[]; adminRoute: string }) {
  return (
    <>
      {bloques.map((b, i) => {
        switch (b.tipo) {
          case "titulo": {
            // El h1 del capítulo es el de la página; los demás bajan un nivel.
            const Etiqueta = (["h1", "h2", "h3"] as const)[b.nivel - 1] ?? "h3";
            return (
              <Etiqueta id={b.id} key={i} tabIndex={-1}>
                {b.texto}
              </Etiqueta>
            );
          }
          case "parrafo":
            return (
              <p key={i}>
                <EnLinea adminRoute={adminRoute} lineas={b.contenido} />
              </p>
            );
          case "lista": {
            const elementos = b.elementos.map((e, j) => (
              <li key={j}>
                <EnLinea adminRoute={adminRoute} lineas={e.contenido} />
                {e.sublista ? <Bloques adminRoute={adminRoute} bloques={[e.sublista]} /> : null}
              </li>
            ));
            return b.ordenada ? (
              <ol key={i} start={b.inicio}>
                {elementos}
              </ol>
            ) : (
              <ul key={i}>{elementos}</ul>
            );
          }
          case "tabla":
            return (
              <div
                className="pq-ayuda__tabla"
                key={i}
                role="region"
                tabIndex={0}
                aria-label="Tabla"
              >
                <table>
                  <thead>
                    <tr>
                      {b.cabecera.map((c, j) => (
                        <th key={j} scope="col">
                          <EnLinea adminRoute={adminRoute} lineas={c} />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.filas.map((f, j) => (
                      <tr key={j}>
                        {f.map((c, k) => (
                          <td key={k}>
                            <EnLinea adminRoute={adminRoute} lineas={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "cita":
            return (
              <aside className="pq-ayuda__nota" key={i}>
                <Bloques adminRoute={adminRoute} bloques={b.bloques} />
              </aside>
            );
          case "imagen":
            return b.alt ? (
              <p className="pq-ayuda__captura" key={i}>
                <em>Captura: {b.alt}</em>
              </p>
            ) : null;
        }
      })}
    </>
  );
}
