/**
 * Reglas puras de los cambios de saneamiento (`scripts/saneo/cambios.ts`): qué celdas puede tocar,
 * qué se cambia en ellas y cómo se valida la copia previa antes de deshacer. Aquí, y no en el
 * script, para poder probarlas.
 */

/** Los dos enlaces de «Nosotros» que pasan a `https://` (los dos sitios responden por https). */
export const ENLACES_A_HTTPS = ["http://tumaquinaria.com.co", "http://maquitecno.co"] as const;

/** La página de pruebas que se despublica (no se borra). Tienen que coincidir las dos cosas. */
export const PAGINA_DEMO = { slug: "openhous", titulo: "Demo código" } as const;

/**
 * LAS ÚNICAS celdas que el script puede escribir, al aplicar y al deshacer. `conversion` es el
 * tipo de Postgres al que se convierte el valor (texto fijo del código, nunca de la copia).
 */
export const CELDAS = [
  { tabla: "paginas_blocks_presentacion_imagen", columna: "texto", conversion: "jsonb" },
  { tabla: "_paginas_blocks_pres_imagen_v", columna: "texto", conversion: "jsonb" },
  { tabla: "paginas", columna: "_status", conversion: "enum_paginas_status" },
  { tabla: "_paginas_v", columna: "version__status", conversion: "enum__paginas_v_version_status" },
] as const;

export type Celda = (typeof CELDAS)[number];
export type Cambio = {
  tabla: string;
  columna: string;
  /** El `id` de la fila, como texto. */
  id: string;
  /** El valor de antes y el de después, como texto (el JSON, tal como lo da Postgres). */
  antes: string;
  despues: string;
  motivo: string;
};

/** Los únicos parámetros que puede llevar la cadena de conexión: ninguno cambia a qué base va. */
export const PARAMETROS_ADMITIDOS = [
  "sslmode",
  "channel_binding",
  "uselibpqcompat",
  "application_name",
  "connect_timeout",
] as const;

/**
 * LA CADENA NO PUEDE DESVIAR LA CONEXIÓN. El cliente de Postgres copia los parámetros de la cadena
 * (`?host=…`, `?port=…`, `?user=…`) por encima de lo que dice su parte principal: con
 * `…@hostA/base?host=hostB` la guarda vería `hostA` y la conexión iría a `hostB`. Por eso solo se
 * admiten los parámetros de `PARAMETROS_ADMITIDOS` y un host normal (sin `%`: un host codificado
 * es una ruta de socket). Devuelve el motivo para parar, sin la cadena ni valores, o `null`.
 */
export function cadenaDesviada(cadena: string): string | null {
  let u: URL;
  try {
    u = new URL(cadena);
  } catch {
    return "la cadena de conexión no es válida (no se muestra).";
  }
  if (!/^[a-z0-9.-]+$/i.test(u.hostname)) {
    return "el host de la cadena de conexión no es un nombre normal.";
  }
  // Con usuario y base escritos: si faltan, el cliente los toma de variables del entorno
  // (`PGUSER`, `PGDATABASE`) y la conexión iría a otra base del mismo host.
  if (!u.username || u.pathname.length < 2) {
    return "la cadena de conexión no trae el usuario o el nombre de la base.";
  }
  const admitidos: readonly string[] = PARAMETROS_ADMITIDOS;
  const sobran = [...new Set([...u.searchParams.keys()])].filter(
    (k) => !admitidos.includes(k) || !/^[a-z_]+$/.test(k),
  );
  if (sobran.length) {
    // Solo los NOMBRES, y solo si son letras: nunca un valor.
    const nombres = sobran.filter((k) => /^[a-z_]{1,30}$/i.test(k));
    return `la cadena de conexión lleva parámetros que este script no admite (${nombres.join(", ") || "con nombre raro"}). Usa la cadena tal como la da el panel de la base.`;
  }
  return null;
}

/**
 * LA GUARDA DE LA BASE. `esperado` es lo que escribió a mano quien ejecuta el runbook: el host de
 * la base o su primer segmento (hasta el primer punto). Devuelve el motivo para parar, o `null` si
 * coincide con el host de la cadena de conexión. Sin distinguir mayúsculas; nada de coincidencias
 * parciales.
 */
export function hostNoEsperado(host: string, esperado: string | undefined): string | null {
  const dicho = (esperado ?? "").trim().toLowerCase();
  if (!dicho) return "falta SANEO_HOST_ESPERADO (el host de la base, escrito a mano).";
  const real = host.trim().toLowerCase();
  const primero = real.split(".")[0]!;
  if (real && (dicho === real || dicho === primero)) return null;
  // Sin repetir lo que se escribió: si alguien pega ahí la cadena por error, no sale en pantalla.
  return `el host esperado no es el de la cadena de conexión («${real}»).`;
}

export const celdaDe = (tabla: string, columna: string): Celda | undefined =>
  CELDAS.find((c) => c.tabla === tabla && c.columna === columna);

/**
 * Un JSON (como texto) con los dos enlaces en https, y cuántos se cambiaron. `null` si no hay nada
 * que cambiar. Solo el enlace exacto: no toca una dirección más larga que empiece igual
 * (`http://maquitecno.com`, `http://tumaquinaria.com.co.otro.sitio`).
 */
export function aHttps(json: string): { texto: string; cambiados: number } | null {
  let texto = json;
  let cambiados = 0;
  for (const enlace of ENLACES_A_HTTPS) {
    const trozos = texto.split(enlace);
    let salida = trozos[0]!;
    for (const resto of trozos.slice(1)) {
      // El enlace sigue (otro dominio) si después viene letra, número, guion o «.algo».
      const sigue = /^([\w-]|\.[\w-])/.test(resto);
      if (!sigue) cambiados++;
      salida += (sigue ? enlace : enlace.replace(/^http:/, "https:")) + resto;
    }
    texto = salida;
  }
  if (!cambiados) return null;
  // Sigue siendo JSON válido: solo se añade una letra dentro de cadenas.
  JSON.parse(texto);
  return { texto, cambiados };
}

/** ¿Es `despues` exactamente lo que este script haría con `antes` en esa celda? */
export function cambioPrevisto(c: Pick<Cambio, "columna" | "antes" | "despues">): boolean {
  if (c.columna === "texto") return aHttps(c.antes)?.texto === c.despues;
  return c.antes === "published" && c.despues === "draft";
}

/**
 * La copia previa, leída de un fichero: solo vale si CADA cambio apunta a una celda permitida y es
 * uno de los que hace este script. Así un fichero equivocado o tocado a mano no puede hacer
 * escribir en otra tabla ni otro valor.
 */
export function validarCopia(dato: unknown): Cambio[] {
  if (!Array.isArray(dato)) throw new Error("La copia no es una lista de cambios.");
  return dato.map((x, i) => {
    const c = x as Partial<Cambio> | null;
    const texto = (v: unknown) => typeof v === "string";
    if (
      !c ||
      !texto(c.tabla) ||
      !texto(c.columna) ||
      !texto(c.id) ||
      !texto(c.antes) ||
      !texto(c.despues)
    ) {
      throw new Error(`La copia tiene un cambio mal formado (n.º ${i + 1}).`);
    }
    if (!celdaDe(c.tabla!, c.columna!)) {
      throw new Error(`La copia nombra una celda que este script no toca (n.º ${i + 1}).`);
    }
    // Y solo los cambios que hace este script: publicado → borrador, o http → https en esos dos
    // enlaces. Así una copia tocada a mano no puede escribir otro valor en esas celdas.
    if (!cambioPrevisto({ columna: c.columna!, antes: c.antes!, despues: c.despues! })) {
      throw new Error(`La copia trae un cambio que este script no hace (n.º ${i + 1}).`);
    }
    return {
      tabla: c.tabla!,
      columna: c.columna!,
      id: c.id!,
      antes: c.antes!,
      despues: c.despues!,
      motivo: texto(c.motivo) ? c.motivo! : "",
    };
  });
}
