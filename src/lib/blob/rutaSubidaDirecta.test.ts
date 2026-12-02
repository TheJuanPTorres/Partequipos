import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import type { Config, Endpoint, PayloadRequest } from "payload";

import {
  MANEJADOR_ADAPTADOR,
  MANEJADOR_PROPIO,
  RUTA_SUBIDA_DIRECTA,
  endurecerSubidaDirecta,
  rutaSubidaDirecta,
  type UtilidadesDeRecibo,
} from "./rutaSubidaDirecta";
import { rutaEnElAlmacen } from "./huerfanoRechazado";

/**
 * GUARDARRAÍL (decisión de dirección del 2026-10-05, CLAUDE.md §10.39): la
 * subida directa depende de DOS nombres internos del adaptador
 * `@payloadcms/storage-vercel-blob` —su ruta del permiso y su manejador del
 * navegador—, que nuestro plugin sustituye por los endurecidos. Si una
 * actualización de Payload los renombra o cambia su forma, la sustitución
 * dejaría de ocurrir SIN ERROR, y volverían el permiso sin topes y el aviso en
 * inglés. Esta prueba construye la config con el adaptador REAL y falla.
 */
const TOKEN = "vercel_blob_rw_abc123def456_xyz789";

function configBase(): Config {
  return {
    collections: [
      { slug: "documentos", upload: { mimeTypes: ["application/pdf"] }, fields: [] },
      { slug: "media", upload: { mimeTypes: ["image/png"] }, fields: [] },
    ],
  } as unknown as Config;
}

async function conAdaptador(): Promise<Config> {
  const c = await vercelBlobStorage({
    enabled: true,
    clientUploads: true,
    addRandomSuffix: true,
    collections: { documentos: true, media: true },
    token: TOKEN,
  })(configBase());
  return c;
}

const rutas = (c: Config) =>
  (c.endpoints ?? []).filter((e) => e.path?.startsWith(RUTA_SUBIDA_DIRECTA));
const caminos = (c: Config) =>
  (c.admin?.components?.providers ?? []).map((p) =>
    typeof p === "object" && p && "path" in p ? p.path : p,
  );

describe("subida directa: lo que el adaptador registra (falla si cambia en una actualización)", () => {
  it("una ruta POST con ese nombre exacto", async () => {
    const r = rutas(await conAdaptador());
    assert.equal(r.length, 1, `el adaptador ya no registra «${RUTA_SUBIDA_DIRECTA}»`);
    assert.equal(r[0]!.path, RUTA_SUBIDA_DIRECTA);
    assert.equal(r[0]!.method, "post");
    assert.equal(typeof r[0]!.handler, "function");
  });

  it("un proveedor por colección con su manejador de navegador, y los datos que usamos", async () => {
    const c = await conAdaptador();
    const provs = (c.admin?.components?.providers ?? []).filter(
      (p) => typeof p === "object" && p && "path" in p && p.path === MANEJADOR_ADAPTADOR,
    ) as { clientProps?: Record<string, unknown> }[];
    assert.equal(
      provs.length,
      2,
      `el manejador del adaptador ya no se llama «${MANEJADOR_ADAPTADOR}»`,
    );
    for (const p of provs) {
      // `ManejadorSubidaDirecta` recibe exactamente estas props.
      assert.equal(p.clientProps?.serverHandlerPath, RUTA_SUBIDA_DIRECTA);
      assert.equal(p.clientProps?.enabled, true);
      assert.equal((p.clientProps?.extra as { addRandomSuffix?: boolean })?.addRandomSuffix, true);
    }
    assert.ok(c.admin?.dependencies?.[MANEJADOR_ADAPTADOR], "falta en el mapa de importación");
  });
});

describe("subida directa: nuestro plugin las sustituye", () => {
  it("la ruta del permiso queda con el manejador endurecido", async () => {
    const antes = await conAdaptador();
    const original = rutas(antes)[0]!.handler;
    const despues = endurecerSubidaDirecta(TOKEN)(antes) as Config;
    const r = rutas(despues);
    assert.equal(r.length, 1);
    assert.notEqual(r[0]!.handler, original);
  });

  it("el manejador del navegador queda el nuestro, sin rastro del del adaptador", async () => {
    const despues = endurecerSubidaDirecta(TOKEN)(await conAdaptador()) as Config;
    const c = caminos(despues);
    assert.ok(!c.includes(MANEJADOR_ADAPTADOR));
    assert.equal(c.filter((x) => x === MANEJADOR_PROPIO).length, 2);
    assert.ok(despues.admin?.dependencies?.[MANEJADOR_PROPIO]);
  });
});

/*
 * PAYLOAD 3.90: la subida directa exige un RECIBO firmado. Antes de esta batería la ruta propia no
 * lo emitía y el panel no podía subir nada, sin que ninguna prueba lo viera. Las utilidades de
 * Payload (que necesitan base y secreto) se sustituyen por dobles que registran sus llamadas.
 */
describe("subida directa: recibo y permiso de la ruta endurecida (Payload 3.90)", () => {
  const RECIBO = "recibo-firmado-de-prueba";
  const CARPETA = "0b6f6f0e-1111-4222-8333-444455556666";
  type Llamadas = { emitir: unknown[]; verificar: unknown[] };

  const utilidades = (llamadas: Llamadas, reciboValido = true): UtilidadesDeRecibo => ({
    comprobarAcceso: async () => {},
    comprobarTipo: () => {},
    emitir: (async (args: { filename: string }) => {
      llamadas.emitir.push(args);
      return {
        _objectKey: CARPETA,
        clientUploadContext: { _objectKey: CARPETA, prefix: "", signedReceipt: RECIBO },
        fileKey: `${CARPETA}/${args.filename}`,
        sanitizedDocPrefix: "",
        sanitizedFilename: args.filename,
      };
    }) as unknown as UtilidadesDeRecibo["emitir"],
    verificar: ((args: { expectedFileKey: string; signedReceipt: string }) => {
      llamadas.verificar.push(args);
      if (!reciboValido || args.signedReceipt !== RECIBO) throw new Error("recibo no válido");
      return { context: {}, filename: args.expectedFileKey };
    }) as unknown as UtilidadesDeRecibo["verificar"],
  });

  const peticion = (
    cuerpoJson: unknown,
    { user = { id: 1 } as unknown, puedeCrear = true, emitir = false } = {},
  ) =>
    ({
      user,
      t: ((k: string) => k) as unknown,
      json: async () => cuerpoJson,
      searchParams: new URLSearchParams(emitir ? "issue-client-upload=1" : ""),
      url: "https://ejemplo.vercel.app/api/vercel-blob-client-upload-route/",
      headers: new Headers({ host: "ejemplo.vercel.app" }),
      payload: {
        collections: {
          documentos: { config: { access: { create: () => puedeCrear } } },
          media: { config: { access: { create: () => puedeCrear } } },
        },
        logger: { error: () => {} },
      },
    }) as unknown as PayloadRequest;

  const pedirRecibo = (filename: string, coleccion: string, mimeType: string, extra = {}) => ({
    collectionSlug: coleccion,
    filename,
    mimeType,
    ...extra,
  });
  const pedirPermiso = (pathname: string, carga: unknown) => ({
    type: "blob.generate-client-token",
    payload: {
      pathname,
      clientPayload: typeof carga === "string" ? carga : JSON.stringify(carga),
      multipart: false,
    },
  });

  const estado = async (manejador: NonNullable<Endpoint["handler"]>, req: PayloadRequest) => {
    try {
      return (await manejador(req)).status;
    } catch (e) {
      return (e as { status?: number }).status ?? 500;
    }
  };
  const con = (llamadas: Llamadas, reciboValido = true) =>
    rutaSubidaDirecta(TOKEN, utilidades(llamadas, reciboValido)) as NonNullable<
      Endpoint["handler"]
    >;
  const nuevas = (): Llamadas => ({ emitir: [], verificar: [] });

  it("sin sesión: 403, en los dos pasos", async () => {
    const m = con(nuevas());
    const recibo = pedirRecibo("ficha.pdf", "documentos", "application/pdf");
    assert.equal(await estado(m, peticion(recibo, { user: null, emitir: true })), 403);
    const permiso = pedirPermiso(`${CARPETA}/ficha.pdf`, {
      collectionSlug: "documentos",
      signedReceipt: RECIBO,
    });
    assert.equal(await estado(m, peticion(permiso, { user: null })), 403);
  });

  it("con sesión pero SIN permiso de crear: 403, y no se emite recibo", async () => {
    const llamadas = nuevas();
    const recibo = pedirRecibo("ficha.pdf", "documentos", "application/pdf");
    assert.equal(
      await estado(con(llamadas), peticion(recibo, { puedeCrear: false, emitir: true })),
      403,
    );
    assert.equal(llamadas.emitir.length, 0);
  });

  it("el recibo se niega a otra colección, a un nombre con carpeta, a otro tipo y a un prefijo", async () => {
    const llamadas = nuevas();
    const m = con(llamadas);
    const casos = [
      pedirRecibo("anim.json", "animaciones", "application/json"),
      pedirRecibo("a/b.pdf", "documentos", "application/pdf"),
      pedirRecibo("ficha.pdf", "documentos", "image/png"),
      pedirRecibo("ficha.pdf", "documentos", "application/pdf", { docPrefix: "otra-carpeta" }),
      { collectionSlug: "documentos" },
    ];
    for (const c of casos) assert.equal(await estado(m, peticion(c, { emitir: true })), 400);
    assert.equal(llamadas.emitir.length, 0);
  });

  it("EMITE el recibo: nombre, ruta en carpeta nueva y la firma (lo que el panel necesita)", async () => {
    const llamadas = nuevas();
    const r = await con(llamadas)(
      peticion(pedirRecibo("foto.png", "media", "image/png"), { emitir: true }),
    );
    assert.equal(r.status, 200);
    const json = (await r.json()) as {
      clientUploadContext: { signedReceipt: string };
      filename: string;
      pathname: string;
    };
    assert.equal(json.clientUploadContext.signedReceipt, RECIBO);
    assert.equal(json.filename, "foto.png");
    assert.equal(json.pathname, `${CARPETA}/foto.png`);
    // Sin prefijo del cliente y sin prefijos compuestos: la carpeta la decide el servidor.
    const args = llamadas.emitir[0] as Record<string, unknown>;
    assert.equal(args.collectionPrefix, "");
    assert.equal(args.docPrefix, undefined);
  });

  it("firma el permiso SOLO con un recibo válido para esa ruta exacta", async () => {
    const llamadas = nuevas();
    const ruta = `${CARPETA}/ficha.pdf`;
    const r = await con(llamadas)(
      peticion(pedirPermiso(ruta, { collectionSlug: "documentos", signedReceipt: RECIBO })),
    );
    assert.equal(r.status, 200);
    const json = (await r.json()) as { type: string; clientToken: string };
    assert.equal(json.type, "blob.generate-client-token");
    assert.match(json.clientToken, /^vercel_blob_client_/);
    assert.equal((llamadas.verificar[0] as { expectedFileKey: string }).expectedFileKey, ruta);
  });

  it("sin recibo, con el formato antiguo o con un recibo que no vale: 400 (falla cuando debe)", async () => {
    const ruta = `${CARPETA}/ficha.pdf`;
    const m = con(nuevas());
    // Así pedía el permiso nuestro manejador hasta Payload 3.89: la colección a secas.
    assert.equal(await estado(m, peticion(pedirPermiso(ruta, "documentos"))), 400);
    assert.equal(
      await estado(m, peticion(pedirPermiso(ruta, { collectionSlug: "documentos" }))),
      400,
    );
    assert.equal(
      await estado(
        con(nuevas(), false),
        peticion(pedirPermiso(ruta, { collectionSlug: "documentos", signedReceipt: RECIBO })),
      ),
      400,
    );
  });

  it("el permiso nunca deja sobrescribir ni añade sufijo, y lleva el tope de la colección", async () => {
    const r = await con(nuevas())(
      peticion(
        pedirPermiso(`${CARPETA}/ficha.pdf`, {
          collectionSlug: "documentos",
          signedReceipt: RECIBO,
        }),
      ),
    );
    const { clientToken } = (await r.json()) as { clientToken: string };
    // El permiso de Vercel lleva sus condiciones en claro, en base64, tras la firma.
    const interior = Buffer.from(clientToken.split("_").pop() ?? "", "base64").toString("utf8");
    const condiciones = JSON.parse(
      Buffer.from(interior.slice(interior.indexOf(".") + 1), "base64").toString("utf8"),
    ) as Record<string, unknown>;
    assert.equal(condiciones.allowOverwrite, false);
    assert.equal(condiciones.addRandomSuffix, false);
    assert.equal(condiciones.maximumSizeInBytes, 30 * 1024 * 1024);
    assert.deepEqual(condiciones.allowedContentTypes, ["application/pdf"]);
  });
});

describe("subida directa: dónde está el fichero para borrarlo si se rechaza", () => {
  it("con carpeta del recibo, dentro de ella; sin ella o con una rara, en la raíz", () => {
    const carpeta = "0b6f6f0e-1111-4222-8333-444455556666";
    assert.equal(
      rutaEnElAlmacen("foto 1.png", { clientUploadContext: { _objectKey: carpeta } }),
      `${carpeta}/foto%201.png`,
    );
    assert.equal(rutaEnElAlmacen("foto.png"), "foto.png");
    assert.equal(rutaEnElAlmacen("foto.png", { clientUploadContext: {} }), "foto.png");
    assert.equal(
      rutaEnElAlmacen("foto.png", { clientUploadContext: { _objectKey: "../otro" } }),
      "foto.png",
    );
  });
});
