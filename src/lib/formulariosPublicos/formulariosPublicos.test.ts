import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { CAMPO_TIEMPO, CAMPO_TRAMPA } from "@/lib/formularios/camposAntiSpam";

import { celdaCsv, csvDeRespuestas } from "./csv";
import { definicionDeDoc, enlaceDeTerminos, type DocFormulario } from "./definicion";
import { procesarFormularioPublico, type DependenciasPublicas } from "./procesar";
import { claveDeEtiqueta, claveUnica, type FormularioDef } from "./tipos";
import { validarRespuesta } from "./validar";

const DOC: DocFormulario = {
  id: 5,
  titulo: "Open House",
  slug: "openhouse",
  activo: true,
  campos: [
    { etiqueta: "Nombre completo", tipo: "texto", obligatorio: true },
    { etiqueta: "Cédula", tipo: "texto", ayuda: "Solo si es imprescindible." },
    { etiqueta: "Teléfono", tipo: "telefono", obligatorio: true, ancho: "medio" },
    { etiqueta: "Correo", tipo: "correo", obligatorio: true, ancho: "medio" },
    { etiqueta: "¿Tienes maquinaria pesada?", tipo: "si-no", obligatorio: true },
    {
      etiqueta: "¿A cuál Open House vas a asistir?",
      tipo: "lista",
      obligatorio: true,
      opciones: [{ etiqueta: "Cali" }, { valor: "med", etiqueta: "Medellín" }],
    },
    { etiqueta: "Acompañantes", tipo: "numero" },
    {
      etiqueta: "¿Eres cliente actual?",
      tipo: "opciones",
      opciones: [{ etiqueta: "Sí" }, { etiqueta: "No" }],
    },
    { etiqueta: "Comentarios", tipo: "area" },
    { etiqueta: "Quiero recibir novedades", tipo: "casilla" },
  ],
  terminosActivos: true,
  terminosEnlace: "/terminos/",
};
const DEF = definicionDeDoc(DOC) as FormularioDef;
const nombre = (etiqueta: string) => `c_${DEF.campos.find((c) => c.etiqueta === etiqueta)?.clave}`;

function envio(extra: Record<string, string | null> = {}) {
  const f = new FormData();
  const base: Record<string, string> = {
    formulario: "5",
    origen: "/openhouse",
    [nombre("Nombre completo")]: "Ana Pérez",
    [nombre("Teléfono")]: "+57 317 670 7071",
    [nombre("Correo")]: "Ana@Ejemplo.test",
    [nombre("¿Tienes maquinaria pesada?")]: "si",
    [nombre("¿A cuál Open House vas a asistir?")]: "Cali",
    [nombre("Acompañantes")]: "2",
    [nombre("¿Eres cliente actual?")]: "No",
    autorizacion: "on",
    terminos: "on",
    "cf-turnstile-response": "XXXX.DUMMY.TOKEN.XXXX",
    [CAMPO_TIEMPO]: String(Date.now() - 60_000),
  };
  for (const [k, v] of Object.entries({ ...base, ...extra })) if (v !== null) f.set(k, v);
  return f;
}

describe("claves y definición", () => {
  it("la clave sale de la etiqueta, sin tildes ni símbolos, y es única", () => {
    assert.equal(
      claveDeEtiqueta("¿A cuál Open House vas a asistir?"),
      "a_cual_open_house_vas_a_asistir",
    );
    assert.equal(claveDeEtiqueta("NIT"), "nit");
    assert.equal(claveDeEtiqueta("1. Nombre"), "campo_1_nombre");
    assert.equal(claveUnica("nit", new Set(["nit"])), "nit_2");
  });
  it("conserva el orden, los tipos y los anchos; los valores de las opciones salen de la etiqueta", () => {
    assert.equal(DEF.campos.length, 10);
    assert.equal(DEF.campos[2]?.ancho, "medio");
    assert.deepEqual(DEF.campos[5]?.opciones, [
      { valor: "Cali", etiqueta: "Cali" },
      { valor: "med", etiqueta: "Medellín" },
    ]);
    assert.equal(DEF.terminos?.enlace, "/terminos/");
  });
  it("un tipo fuera de la lista, un campo sin etiqueta o una lista sin opciones no pasan", () => {
    const d = definicionDeDoc({
      id: 1,
      titulo: "X",
      campos: [
        { etiqueta: "Archivo", tipo: "archivo" },
        { etiqueta: "", tipo: "texto" },
        { etiqueta: "Lista vacía", tipo: "lista" },
        { etiqueta: "Bien", tipo: "texto" },
      ],
    });
    assert.deepEqual(
      d?.campos.map((c) => c.etiqueta),
      ["Bien"],
    );
  });
  it("un formulario apagado o sin título no existe", () => {
    assert.equal(definicionDeDoc({ id: 1, titulo: "X", activo: false }), null);
    assert.equal(definicionDeDoc({ id: 1, titulo: " " }), null);
  });
  it("los términos: ruta del sitio o https://; nada más", () => {
    assert.equal(enlaceDeTerminos("/terminos/"), "/terminos/");
    assert.equal(enlaceDeTerminos("https://ejemplo.test/t"), "https://ejemplo.test/t");
    for (const mal of ["javascript:alert(1)", "//otro.test/", "http://x.test", "terminos", ""]) {
      assert.equal(enlaceDeTerminos(mal), null, mal);
    }
  });
});

describe("validarRespuesta: cada campo contra su definición", () => {
  it("un envío correcto trae los valores en el orden del formulario", () => {
    const r = validarRespuesta(DEF, envio());
    assert.equal(r.ok, true);
    if (!r.ok) return;
    assert.equal(r.terminos, true);
    assert.deepEqual(
      r.valores.map((v) => v.valor),
      ["Ana Pérez", "", "+57 317 670 7071", "ana@ejemplo.test", "Sí", "Cali", "2", "No", "", "No"],
    );
  });
  it("lo obligatorio que falta", () => {
    const r = validarRespuesta(DEF, envio({ [nombre("Nombre completo")]: " " }));
    assert.equal(r.ok, false);
    if (!r.ok) assert.deepEqual(Object.keys(r.errores), [nombre("Nombre completo")]);
  });
  it("tipo: correo, teléfono y número", () => {
    for (const [campo, malo] of [
      ["Correo", "no-es-correo"],
      ["Teléfono", "123"],
      ["Acompañantes", "dos"],
    ] as const) {
      const r = validarRespuesta(DEF, envio({ [nombre(campo)]: malo }));
      assert.equal(r.ok, false, campo);
    }
    assert.equal(validarRespuesta(DEF, envio({ [nombre("Acompañantes")]: "1,5" })).ok, true);
  });
  it("opciones permitidas: una que no existe se rechaza (lista, opciones y sí/no)", () => {
    for (const [campo, malo] of [
      ["¿A cuál Open House vas a asistir?", "Bogotá"],
      ["¿Eres cliente actual?", "Quizá"],
      ["¿Tienes maquinaria pesada?", "tal vez"],
    ] as const) {
      assert.equal(validarRespuesta(DEF, envio({ [nombre(campo)]: malo })).ok, false, campo);
    }
    // La lista guarda la etiqueta de la opción elegida.
    const r = validarRespuesta(
      DEF,
      envio({ [nombre("¿A cuál Open House vas a asistir?")]: "med" }),
    );
    assert.equal(r.ok && r.valores[5]?.valor, "Medellín");
  });
  it("un campo que el formulario no tiene se RECHAZA", () => {
    for (const intruso of ["c_no_existe", "admin", "html", "c_"]) {
      const r = validarRespuesta(DEF, envio({ [intruso]: "x" }));
      assert.equal(r.ok, false, intruso);
      if (!r.ok) assert.ok(r.errores.formulario, intruso);
    }
  });
  it("un campo repetido (dos valores para el mismo) se rechaza", () => {
    const f = envio();
    f.append(nombre("Nombre completo"), "Otro");
    assert.equal(validarRespuesta(DEF, f).ok, false);
  });
  it("la casilla de tratamiento de datos es SIEMPRE obligatoria", () => {
    for (const v of [null, "", "off", "true"]) {
      const r = validarRespuesta(DEF, envio({ autorizacion: v }));
      assert.equal(r.ok, false);
      if (!r.ok) assert.match(r.errores.autorizacion ?? "", /autorizar el tratamiento/);
    }
    // Aunque el formulario no tenga nada más ni términos.
    const vacio = definicionDeDoc({ id: 2, titulo: "Vacío" }) as FormularioDef;
    const f = new FormData();
    assert.equal(validarRespuesta(vacio, f).ok, false);
    f.set("autorizacion", "on");
    assert.equal(validarRespuesta(vacio, f).ok, true);
  });
  it("los términos: obligatorios si se piden y prohibidos si no", () => {
    assert.equal(validarRespuesta(DEF, envio({ terminos: null })).ok, false);
    const sin = definicionDeDoc({ ...DOC, terminosActivos: false }) as FormularioDef;
    assert.equal(validarRespuesta(sin, envio({ terminos: "on" })).ok, false);
    const r = validarRespuesta(sin, envio({ terminos: null }));
    assert.equal(r.ok && r.terminos, null);
  });
  it("una casilla sin marcar es «No»", () => {
    const r = validarRespuesta(DEF, envio());
    assert.equal(r.ok && r.valores.at(-1)?.valor, "No");
  });
  it("un texto demasiado largo se rechaza", () => {
    const r = validarRespuesta(DEF, envio({ [nombre("Comentarios")]: "x".repeat(2001) }));
    assert.equal(r.ok, false);
  });
});

function deps(over: Partial<DependenciasPublicas> = {}) {
  const guardadas: unknown[] = [];
  const d: DependenciasPublicas = {
    cargarFormulario: async (id) => (id === "5" ? DEF : null),
    verificar: async () => true,
    guardar: async (r) => void guardadas.push(r),
    registrarError: () => {},
    ...over,
  };
  return { d, guardadas };
}

describe("procesarFormularioPublico", () => {
  it("envío correcto: se guarda con la prueba de la autorización y los términos", async () => {
    const { d, guardadas } = deps();
    const r = await procesarFormularioPublico(envio(), d);
    assert.equal(r.estado, "ok");
    const g = guardadas[0] as Record<string, unknown>;
    assert.equal(g.formularioId, 5);
    assert.equal(g.terminos, true);
    assert.match(String(g.autorizacionTexto), /^Autorizo el tratamiento/);
    assert.equal(g.origen, "/openhouse");
  });
  it("sin la casilla de datos NO se guarda ni se pregunta a Turnstile", async () => {
    let preguntado = false;
    const { d, guardadas } = deps({ verificar: async () => ((preguntado = true), true) });
    const r = await procesarFormularioPublico(envio({ autorizacion: null }), d);
    assert.equal(r.estado, "error");
    assert.ok(r.errores?.autorizacion);
    assert.equal(preguntado, false);
    assert.equal(guardadas.length, 0);
  });
  it("un formulario que no existe o está apagado: error, nada guardado", async () => {
    const { d, guardadas } = deps();
    const r = await procesarFormularioPublico(envio({ formulario: "99" }), d);
    assert.equal(r.estado, "error");
    assert.equal(guardadas.length, 0);
  });
  it("campo trampa: responde «enviado» sin guardar", async () => {
    const { d, guardadas } = deps();
    const r = await procesarFormularioPublico(envio({ [CAMPO_TRAMPA]: "http://spam.test" }), d);
    assert.equal(r.estado, "ok");
    assert.equal(guardadas.length, 0);
  });
  it("tiempo mínimo y límite por IP", async () => {
    const { d, guardadas } = deps();
    const rapido = await procesarFormularioPublico(
      envio({ [CAMPO_TIEMPO]: String(Date.now() - 500) }),
      d,
    );
    assert.equal(rapido.estado, "error");
    const limitado = await procesarFormularioPublico(envio(), { ...d, permitirIp: () => false });
    assert.equal(limitado.estado, "error");
    assert.equal(guardadas.length, 0);
  });
  it("Turnstile rechaza o la base falla: error y vuelven los valores", async () => {
    const t = await procesarFormularioPublico(envio(), deps({ verificar: async () => false }).d);
    assert.equal(t.estado, "error");
    assert.equal(t.valores?.[nombre("Nombre completo")], "Ana Pérez");
    const b = await procesarFormularioPublico(
      envio(),
      deps({
        guardar: async () => {
          throw new Error("base caída");
        },
      }).d,
    );
    assert.equal(b.estado, "error");
  });
  it("el id del formulario no basta: los campos son los de la definición guardada", async () => {
    const { d } = deps();
    const r = await procesarFormularioPublico(envio({ c_inventado: "x" }), d);
    assert.equal(r.estado, "error");
  });
});

describe("CSV", () => {
  it("neutraliza fórmulas y entrecomilla", () => {
    assert.equal(celdaCsv("=SUMA(1;2)"), '"\'=SUMA(1;2)"');
    assert.equal(celdaCsv("+57 300"), "'+57 300");
    assert.equal(celdaCsv("-5"), "'-5");
    assert.equal(celdaCsv("@usuario"), "'@usuario");
    assert.equal(celdaCsv('dice "hola"; adiós'), '"dice ""hola""; adiós"');
    assert.equal(celdaCsv("normal"), "normal");
  });
  it("columnas de la definición más las de respuestas viejas, con las dos casillas al final", () => {
    const csv = csvDeRespuestas(
      [{ clave: "nombre", etiqueta: "Nombre" }],
      [
        {
          createdAt: "2026-11-27T10:00:00Z",
          valores: [
            { clave: "nombre", etiqueta: "Nombre", valor: "Ana" },
            { clave: "viejo", etiqueta: "Campo quitado", valor: "dato" },
          ],
          autorizacionDatos: true,
          terminosAceptados: null,
          origen: "/openhouse",
        },
      ],
    );
    const [cab, fila] = csv.replace("﻿", "").split("\r\n");
    assert.equal(
      cab,
      "Fecha;Nombre;Campo quitado;Autorizó el tratamiento de datos;Aceptó los términos;Origen",
    );
    assert.equal(fila, "2026-11-27 10:00;Ana;dato;Sí;—;/openhouse");
  });
});
