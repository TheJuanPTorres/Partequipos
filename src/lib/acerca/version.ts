import paquete from "../../../package.json";

type Entorno = Record<string, string | undefined>;

/**
 * VERSIÓN PUBLICADA (tanda 31, T8). El commit y la fecha los fija `next.config.ts` AL CONSTRUIR
 * (`PQ_COMMIT` y `PQ_FECHA_DESPLIEGUE`), así que son los del despliegue que sirve la página. Sin
 * ellos (en local), `null`.
 */
export type VersionPublicada = {
  commit: string | null;
  fecha: string | null;
  entorno: string;
};

const ENTORNOS: Record<string, string> = {
  production: "Sitio publicado",
  preview: "Preview",
};

export function versionPublicada(env: Entorno = process.env): VersionPublicada {
  const sha = (env.PQ_COMMIT ?? "").trim();
  const fecha = (env.PQ_FECHA_DESPLIEGUE ?? "").trim();
  return {
    commit: /^[0-9a-f]{7,40}$/i.test(sha) ? sha.slice(0, 7).toLowerCase() : null,
    fecha: fecha && !Number.isNaN(Date.parse(fecha)) ? fecha : null,
    entorno: ENTORNOS[env.VERCEL_ENV ?? ""] ?? "Local",
  };
}

/** Una pieza del stack con su versión. */
export type PiezaStack = { nombre: string; version: string };

const DECLARADAS: [string, string][] = [
  ["Next.js", "next"],
  ["React", "react"],
  ["Payload", "payload"],
  ["Base de datos (adaptador de Payload)", "@payloadcms/db-postgres"],
  ["Editor de texto (Lexical)", "@payloadcms/richtext-lexical"],
  ["Tailwind CSS", "tailwindcss"],
  ["TypeScript", "typescript"],
];

/** Versiones de `package.json` (Next y Payload van exactas, `versiones-fijas.test.ts`). */
export function stackDeclarado(nodo: string = process.version): PiezaStack[] {
  const todas: Record<string, string> = { ...paquete.devDependencies, ...paquete.dependencies };
  return [
    ...DECLARADAS.flatMap(([nombre, p]) =>
      todas[p] ? [{ nombre, version: todas[p].replace(/^[\^~]/, "") }] : [],
    ),
    { nombre: "Node.js", version: nodo.replace(/^v/, "") },
  ];
}
