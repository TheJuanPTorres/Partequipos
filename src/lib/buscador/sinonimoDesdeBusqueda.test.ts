import assert from "node:assert/strict";
import { test } from "node:test";

import { crearSinonimoDesdeBusqueda } from "./sinonimoDesdeBusqueda";

type Llamada = { op: string; args: Record<string, unknown> };

/** Un Payload de mentira: una búsqueda (id 7, «pajarita») y el global «Buscador». */
function falso(sinonimos = "") {
  const llamadas: Llamada[] = [];
  const estado = { sinonimos, borrada: false };
  const payload = {
    findByID: async (args: Record<string, unknown>) => {
      llamadas.push({ op: "findByID", args });
      return String(args.id) === "7" && !estado.borrada ? { id: 7, texto: "pajarita" } : null;
    },
    findGlobal: async (args: Record<string, unknown>) => {
      llamadas.push({ op: "findGlobal", args });
      return { sinonimos: estado.sinonimos };
    },
    updateGlobal: async (args: Record<string, unknown>) => {
      llamadas.push({ op: "updateGlobal", args });
      estado.sinonimos = (args.data as { sinonimos: string }).sinonimos;
      return {};
    },
    delete: async (args: Record<string, unknown>) => {
      llamadas.push({ op: "delete", args });
      estado.borrada = true;
      return {};
    },
  };
  return { payload: payload as never, llamadas, estado };
}

const editor = { id: 1, rol: "editor" };
const encuentra = (n: number | null) => async () => n;

test("sin sesión o sin rol del panel: 401 y no toca nada", async () => {
  for (const [user, esPersonal] of [
    [null, false],
    [{ id: 9 }, false],
    [null, true],
  ] as const) {
    const f = falso();
    const r = await crearSinonimoDesdeBusqueda({
      payload: f.payload,
      user,
      esPersonal,
      id: "7",
      cuerpo: { apunta: "minicargador" },
      contar: encuentra(3),
    });
    assert.equal(r.status, 401);
    assert.equal(f.llamadas.length, 0);
  }
});

test("todo se hace con el acceso del usuario, nunca saltándolo", async () => {
  const f = falso();
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: "7",
    cuerpo: { apunta: "minicargador", quitar: true },
    contar: encuentra(3),
  });
  assert.equal(r.status, 200);
  assert.deepEqual(
    f.llamadas.map((l) => l.op),
    ["findByID", "findGlobal", "updateGlobal", "delete"],
  );
  for (const l of f.llamadas) {
    assert.equal(l.args.overrideAccess, false, l.op);
    assert.equal(l.args.user, editor, l.op);
  }
});

test("guarda el sinónimo con el texto buscado y quita la búsqueda si ya encuentra", async () => {
  const f = falso("dientes = gets");
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: 7,
    cuerpo: { apunta: "Minicargador", quitar: true },
    contar: encuentra(4),
  });
  assert.equal(r.ok, true);
  assert.equal(r.quitada, true);
  assert.equal(f.estado.sinonimos, "dientes = gets\npajarita = Minicargador");
  assert.match(r.mensaje, /ya encuentra 4 resultados/);
});

test("sin «quitar», la búsqueda se queda en la lista", async () => {
  const f = falso();
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: 7,
    cuerpo: { apunta: "minicargador" },
    contar: encuentra(1),
  });
  assert.equal(r.quitada, false);
  assert.equal(f.estado.borrada, false);
  assert.match(r.mensaje, /1 resultado\./);
});

test("si el destino tampoco encuentra nada, no se guarda", async () => {
  const f = falso();
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: 7,
    cuerpo: { apunta: "zzzz", quitar: true },
    contar: encuentra(0),
  });
  assert.equal(r.status, 422);
  assert.equal(f.estado.sinonimos, "");
  assert.equal(f.estado.borrada, false);
});

test("si no se puede probar, se guarda, pero la búsqueda no se quita", async () => {
  const f = falso();
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: 7,
    cuerpo: { apunta: "minicargador", quitar: true },
    contar: encuentra(null),
  });
  assert.equal(r.status, 200);
  assert.equal(f.estado.sinonimos, "pajarita = minicargador");
  assert.equal(f.estado.borrada, false);
});

test("el término corregido por el editor: se guarda ese, y se prueba la búsqueda entera", async () => {
  const f = falso();
  const consultas: string[] = [];
  const r = await crearSinonimoDesdeBusqueda({
    payload: f.payload,
    user: editor,
    esPersonal: true,
    id: 7,
    cuerpo: { termino: "pajaro", apunta: "minicargador", quitar: true },
    contar: async (consulta) => {
      consultas.push(consulta);
      return consulta === "pajaro" ? 2 : 0;
    },
  });
  assert.equal(r.status, 200);
  assert.equal(f.estado.sinonimos, "pajaro = minicargador");
  assert.deepEqual(consultas, ["pajaro", "pajarita"]);
  // «pajarita» entera sigue sin resultado: no se borra.
  assert.equal(r.quitada, false);
  assert.match(r.mensaje, /se queda en la lista/);
});

test("una búsqueda que ya no existe: 404; un destino vacío: 400", async () => {
  const f = falso();
  const base = { payload: f.payload, user: editor, esPersonal: true, contar: encuentra(3) };
  assert.equal(
    (await crearSinonimoDesdeBusqueda({ ...base, id: "99", cuerpo: { apunta: "x" } })).status,
    404,
  );
  assert.equal(
    (await crearSinonimoDesdeBusqueda({ ...base, id: { $ne: 1 }, cuerpo: { apunta: "x" } })).status,
    404,
  );
  assert.equal((await crearSinonimoDesdeBusqueda({ ...base, id: 7, cuerpo: null })).status, 400);
  assert.equal(f.estado.sinonimos, "");
});
