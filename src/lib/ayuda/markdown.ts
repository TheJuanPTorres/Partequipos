/**
 * INTÉRPRETE DEL MARKDOWN DEL MANUAL (tanda 31, T7). Solo el subconjunto que usa D en
 * `docs/entregables/`: títulos `#`–`###`, párrafos, listas con guiones o numeradas (con un nivel
 * anidado), tablas, citas `>`, imágenes (en el panel, solo su texto alternativo) y, dentro del
 * texto, negrita, cursiva, código y enlaces. Devuelve DATOS, no HTML: el panel los pinta con
 * React, así que nada del texto se interpreta como marcado (sin `dangerouslySetInnerHTML`).
 *
 * Los comentarios HTML no se pintan nunca, salvo `<!-- ayuda: slug, slug -->`, que ata el
 * título siguiente a esas colecciones o globales (el enlace «¿Cómo se usa?»).
 */
export type Linea =
  | { tipo: "texto"; texto: string }
  | { tipo: "negrita"; hijos: Linea[] }
  | { tipo: "cursiva"; hijos: Linea[] }
  | { tipo: "codigo"; texto: string }
  | { tipo: "enlace"; href: string; hijos: Linea[] };

export type ElementoLista = { contenido: Linea[]; sublista?: Bloque };

export type Bloque =
  | { tipo: "titulo"; nivel: 1 | 2 | 3; texto: string; id: string; ayuda: string[] }
  | { tipo: "parrafo"; contenido: Linea[] }
  | { tipo: "lista"; ordenada: boolean; inicio: number; elementos: ElementoLista[] }
  | { tipo: "tabla"; cabecera: Linea[][]; filas: Linea[][][] }
  | { tipo: "cita"; bloques: Bloque[] }
  | { tipo: "imagen"; alt: string };

/** Ancla de un título: minúsculas, sin tildes ni signos, con guiones. */
export function anclaDe(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** El texto plano de unas líneas (para anclas, búsqueda y textos alternativos). */
export function textoPlano(lineas: Linea[]): string {
  return lineas
    .map((l) => (l.tipo === "texto" || l.tipo === "codigo" ? l.texto : textoPlano(l.hijos)))
    .join("");
}

/** Texto en línea: `código`, **negrita**, *cursiva* y [enlace](destino). */
export function enLinea(texto: string): Linea[] {
  const salida: Linea[] = [];
  let resto = texto;
  const patron =
    /`([^`]+)`|\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)|(?<![\w*])\*(?!\s)(.+?)(?<!\s)\*(?![\w*])/;
  while (resto) {
    const m = patron.exec(resto);
    if (!m) {
      salida.push({ tipo: "texto", texto: resto });
      break;
    }
    if (m.index > 0) salida.push({ tipo: "texto", texto: resto.slice(0, m.index) });
    if (m[1] !== undefined) salida.push({ tipo: "codigo", texto: m[1] });
    else if (m[2] !== undefined) salida.push({ tipo: "negrita", hijos: enLinea(m[2]) });
    else if (m[3] !== undefined && m[4] !== undefined)
      salida.push({ tipo: "enlace", href: m[4], hijos: enLinea(m[3]) });
    else if (m[5] !== undefined) salida.push({ tipo: "cursiva", hijos: enLinea(m[5]) });
    resto = resto.slice(m.index + m[0].length);
  }
  return salida;
}

const celdas = (fila: string) =>
  fila
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((c) => enLinea(c.trim()));

const ELEMENTO = /^(\s*)([-*]|(\d+)\.)\s+(.*)$/;

/** Convierte el Markdown en bloques. `ids` evita anclas repetidas dentro del mismo documento. */
export function leerMarkdown(md: string, ids = new Set<string>()): Bloque[] {
  const lineas = md.replace(/\r\n?/g, "\n").split("\n");
  const bloques: Bloque[] = [];
  let ayudaPendiente: string[] = [];
  let i = 0;

  const idUnico = (texto: string) => {
    const base = anclaDe(texto) || "apartado";
    let id = base;
    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
    ids.add(id);
    return id;
  };

  while (i < lineas.length) {
    const linea = lineas[i] ?? "";
    const limpia = linea.trim();

    // Comentarios (pueden ocupar varias líneas); solo cuenta el de `ayuda:`.
    if (limpia.startsWith("<!--")) {
      let comentario = linea;
      while (!comentario.includes("-->") && i + 1 < lineas.length) comentario += `\n${lineas[++i]}`;
      const ayuda = /^<!--\s*ayuda:\s*([\s\S]*?)-->/.exec(comentario.trim());
      if (ayuda) {
        ayudaPendiente = (ayuda[1] ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      }
      i++;
      continue;
    }
    if (!limpia) {
      i++;
      continue;
    }

    const titulo = /^(#{1,3})\s+(.+)$/.exec(limpia);
    if (titulo) {
      const texto = textoPlano(enLinea(titulo[2] ?? ""));
      bloques.push({
        tipo: "titulo",
        nivel: (titulo[1] ?? "#").length as 1 | 2 | 3,
        texto,
        id: idUnico(texto),
        ayuda: ayudaPendiente,
      });
      ayudaPendiente = [];
      i++;
      continue;
    }

    const imagen = /^!\[([^\]]*)\]\([^)]*\)$/.exec(limpia);
    if (imagen) {
      bloques.push({ tipo: "imagen", alt: imagen[1] ?? "" });
      i++;
      continue;
    }

    if (limpia.startsWith(">")) {
      const dentro: string[] = [];
      while (i < lineas.length && (lineas[i] ?? "").trim().startsWith(">")) {
        dentro.push((lineas[i] ?? "").trim().replace(/^>\s?/, ""));
        i++;
      }
      bloques.push({ tipo: "cita", bloques: leerMarkdown(dentro.join("\n"), ids) });
      continue;
    }

    if (limpia.startsWith("|") && /^\|?\s*:?-{3,}/.test((lineas[i + 1] ?? "").trim())) {
      const cabecera = celdas(limpia);
      const filas: Linea[][][] = [];
      i += 2;
      while (i < lineas.length && (lineas[i] ?? "").trim().startsWith("|")) {
        filas.push(celdas(lineas[i] ?? ""));
        i++;
      }
      bloques.push({ tipo: "tabla", cabecera, filas });
      continue;
    }

    const elemento = ELEMENTO.exec(linea);
    if (elemento && (elemento[1] ?? "").length < 2) {
      const ordenada = elemento[3] !== undefined;
      const lista: Bloque & { tipo: "lista" } = {
        tipo: "lista",
        ordenada,
        inicio: ordenada ? Number(elemento[3]) : 1,
        elementos: [],
      };
      while (i < lineas.length) {
        const l = lineas[i] ?? "";
        const m = ELEMENTO.exec(l);
        const sangria = m ? (m[1] ?? "").length : 0;
        if (m && sangria < 2 && (m[3] !== undefined) === ordenada) {
          lista.elementos.push({ contenido: enLinea(m[4] ?? "") });
          i++;
        } else if (m && sangria >= 2 && lista.elementos.length) {
          // Sublista: sus líneas sangradas, sin la sangría.
          const sub: string[] = [];
          while (i < lineas.length) {
            const s = lineas[i] ?? "";
            const ms = ELEMENTO.exec(s);
            if (!ms || (ms[1] ?? "").length < 2) break;
            sub.push(s.replace(/^\s{2,4}/, ""));
            i++;
          }
          const ultimo = lista.elementos.at(-1);
          const [bloque] = leerMarkdown(sub.join("\n"), ids);
          if (ultimo && bloque) ultimo.sublista = bloque;
        } else if (!m && l.trim() && /^\s{2,}/.test(l) && lista.elementos.length) {
          // Continuación del elemento anterior.
          const ultimo = lista.elementos.at(-1);
          ultimo?.contenido.push({ tipo: "texto", texto: " " }, ...enLinea(l.trim()));
          i++;
        } else break;
      }
      bloques.push(lista);
      continue;
    }

    // Párrafo: hasta una línea vacía o el inicio de otro bloque.
    const parrafo: string[] = [limpia];
    i++;
    while (i < lineas.length) {
      const l = (lineas[i] ?? "").trim();
      if (!l || /^(#{1,3}\s|>|\||<!--|!\[)/.test(l) || ELEMENTO.test(lineas[i] ?? "")) break;
      parrafo.push(l);
      i++;
    }
    bloques.push({ tipo: "parrafo", contenido: enLinea(parrafo.join(" ")) });
  }
  return bloques;
}
