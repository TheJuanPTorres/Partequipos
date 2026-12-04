import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  GRACIA_MS,
  INTENCION_MS,
  INTENCION_RAPIDA_MS,
  REPOSO,
  reducirPanel,
  type EfectoPanel,
  type EstadoPanel,
  type EventoPanel,
} from "./panelVideo";

/** Aplica eventos en orden y devuelve el estado final y todos los efectos. */
function correr(eventos: EventoPanel[], desde: EstadoPanel = REPOSO) {
  let estado = desde;
  const efectos: EfectoPanel[] = [];
  for (const ev of eventos) {
    const r = reducirPanel(estado, ev);
    estado = r.estado;
    efectos.push(...r.efectos);
  }
  return { estado, efectos };
}
const tipos = (efs: EfectoPanel[]) => efs.filter((e) => e.tipo !== "cancelar").map((e) => e.tipo);
const programado = (efs: EfectoPanel[], t: string) =>
  efs
    .filter((e) => e.tipo === "programar" && e.temporizador === t)
    .map((e) => (e as { ms: number }).ms);

const entrar = (tarjeta: string, ahora = 0): EventoPanel => ({
  tipo: "entrarTarjeta",
  tarjeta,
  ahora,
});
const salir = (tarjeta: string): EventoPanel => ({ tipo: "salirTarjeta", tarjeta });
const vence = (temporizador: "intencion" | "precarga" | "gracia"): EventoPanel => ({
  tipo: "vence",
  temporizador,
});
const abierta = (dentro = true): EventoPanel => ({ tipo: "abierta", dentro });

describe("panel con vídeo: intención", () => {
  it("400 ms con el cursor dentro abre; a los 150 se precarga", () => {
    const r = correr([entrar("a")]);
    assert.equal(r.estado.fase, "intencion");
    assert.deepEqual(programado(r.efectos, "intencion"), [INTENCION_MS]);
    assert.deepEqual(programado(r.efectos, "precarga"), [150]);
    const r2 = correr([entrar("a"), vence("precarga"), vence("intencion")]);
    assert.equal(r2.estado.fase, "abriendo");
    assert.ok(tipos(r2.efectos).includes("precargar"));
    assert.ok(tipos(r2.efectos).includes("abrir"));
  });

  it("moverse dentro de la tarjeta no reinicia la cuenta", () => {
    const r = correr([entrar("a"), entrar("a", 100), entrar("a", 300)]);
    assert.deepEqual(programado(r.efectos, "intencion"), [INTENCION_MS]);
  });

  it("pasar rápido por una fila: salir cancela, no se abre ninguna", () => {
    const r = correr([
      entrar("a"),
      salir("a"),
      entrar("b", 80),
      salir("b"),
      entrar("c", 160),
      salir("c"),
    ]);
    assert.equal(r.estado.fase, "reposo");
    assert.ok(!tipos(r.efectos).includes("abrir"));
    // Un temporizador que vence tarde (ya cancelado en el DOM) tampoco abre nada.
    assert.equal(reducirPanel(r.estado, vence("intencion")).estado.fase, "reposo");
  });
});

describe("panel con vídeo: abierto", () => {
  const abierto = correr([entrar("a"), vence("intencion"), abierta(true)]).estado;

  it("sigue abierto mientras el cursor esté en el panel, también sobre las vecinas", () => {
    assert.equal(abierto.fase, "abierta");
    const r = correr([salir("a"), entrar("b", 900), salir("b"), entrar("c", 950)], abierto);
    assert.equal(r.estado.fase, "abierta");
    assert.equal(r.estado.tarjeta, "a");
    assert.ok(!tipos(r.efectos).includes("cerrar"));
  });

  it("salir del panel cierra tras la gracia; volver a entrar la cancela", () => {
    const fuera = correr([{ tipo: "salirPanel" }], abierto);
    assert.deepEqual(programado(fuera.efectos, "gracia"), [GRACIA_MS]);
    const vuelve = correr(
      [{ tipo: "salirPanel" }, { tipo: "entrarPanel" }, vence("gracia")],
      abierto,
    );
    assert.equal(vuelve.estado.fase, "abierta");
    const cierra = correr([{ tipo: "salirPanel" }, vence("gracia")], abierto);
    assert.equal(cierra.estado.fase, "cerrando");
    assert.ok(tipos(cierra.efectos).includes("cerrar"));
  });

  it("rueda, Esc, clic fuera, cambio de tamaño o pestaña oculta: cierra ya", () => {
    const r = correr([{ tipo: "cerrarYa" }], abierto);
    assert.equal(r.estado.fase, "cerrando");
    // También mientras se abre, y la intención se cancela sin abrir.
    assert.equal(
      correr([entrar("a"), vence("intencion"), { tipo: "cerrarYa" }]).estado.fase,
      "cerrando",
    );
    const sinAbrir = correr([entrar("a"), { tipo: "cerrarYa" }]);
    assert.equal(sinAbrir.estado.fase, "reposo");
    assert.ok(tipos(sinAbrir.efectos).includes("descartar"));
  });

  it("las salidas durante la animación no cuentan; al terminar se mira dónde quedó el cursor", () => {
    const abriendo = correr([entrar("a"), vence("intencion"), { tipo: "salirPanel" }]);
    assert.equal(abriendo.estado.fase, "abriendo");
    assert.deepEqual(programado(abriendo.efectos, "gracia"), []);
    const fuera = correr([abierta(false)], abriendo.estado);
    assert.deepEqual(programado(fuera.efectos, "gracia"), [GRACIA_MS]);
  });
});

describe("panel con vídeo: cambio rápido", () => {
  it("tras un cierre, otra tarjeta abre a los 120 ms (y precarga ya); pasados 400 ms, a los 400", () => {
    const cerrado = correr([
      entrar("a"),
      vence("intencion"),
      abierta(),
      { tipo: "cerrarYa" },
      { tipo: "cerrada", ahora: 1000 },
    ]).estado;
    assert.equal(cerrado.fase, "reposo");
    const rapida = correr([entrar("b", 1200)], cerrado);
    assert.deepEqual(programado(rapida.efectos, "intencion"), [INTENCION_RAPIDA_MS]);
    assert.ok(tipos(rapida.efectos).includes("precargar"));
    const lenta = correr([entrar("b", 1500)], cerrado);
    assert.deepEqual(programado(lenta.efectos, "intencion"), [INTENCION_MS]);
  });

  it("salir del panel a otra tarjeta: CAMBIO, cierre rápido y la otra abre sin espera", () => {
    const abierto = correr([entrar("a"), vence("intencion"), abierta(true)]).estado;
    const r = correr([{ tipo: "salirPanel" }, entrar("b", 1000)], abierto);
    assert.equal(r.estado.fase, "cerrando");
    assert.deepEqual(
      r.efectos.filter((e) => e.tipo === "cerrar"),
      [{ tipo: "cerrar", tarjeta: "a", rapido: true }],
    );
    const fin = correr([{ tipo: "cerrada", ahora: 1200 }], r.estado);
    assert.equal(fin.estado.fase, "abriendo");
    assert.equal(fin.estado.tarjeta, "b");
    assert.deepEqual(tipos(fin.efectos), ["precargar", "abrir"]);
    // Mientras se cierra, el cursor sigue a otra: abre esa.
    const sigue = correr([entrar("c", 1100), { tipo: "cerrada", ahora: 1200 }], r.estado);
    assert.equal(sigue.estado.tarjeta, "c");
    // Con el cursor dentro del panel, las vecinas que tapa no cuentan.
    assert.equal(correr([entrar("b", 1000)], abierto).estado.fase, "abierta");
  });

  it("al terminar de crecer con el cursor ya sobre otra tarjeta: cambio a esa", () => {
    const abriendo = correr([entrar("a"), vence("intencion")]).estado;
    const r = correr([{ tipo: "abierta", dentro: false, bajo: "b" }], abriendo);
    assert.equal(r.estado.fase, "cerrando");
    assert.equal(r.estado.pendiente, "b");
    // Salir del panel mientras crece y llegar a otra tarjeta: también cambio.
    const r2 = correr([{ tipo: "salirPanel" }, entrar("c", 100)], abriendo);
    assert.equal(r2.estado.pendiente, "c");
    assert.equal(r2.estado.fase, "cerrando");
  });

  it("entrar en otra mientras el panel se cierra: arranca al terminar el cierre", () => {
    const cerrando = correr([
      entrar("a"),
      vence("intencion"),
      abierta(),
      { tipo: "cerrarYa" },
    ]).estado;
    const r = correr([entrar("b", 500), { tipo: "cerrada", ahora: 600 }], cerrando);
    assert.equal(r.estado.fase, "intencion");
    assert.equal(r.estado.tarjeta, "b");
    assert.deepEqual(programado(r.efectos, "intencion"), [INTENCION_RAPIDA_MS]);
    // Si sale antes de que acabe el cierre, no arranca.
    const sale = correr([entrar("b", 500), salir("b"), { tipo: "cerrada", ahora: 600 }], cerrando);
    assert.equal(sale.estado.fase, "reposo");
  });
});
