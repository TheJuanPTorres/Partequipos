import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

import {
  ESPERA_RED_MS,
  hallazgoDeCorte,
  navegadorSinCortePorRed,
  sinCortePorRed,
} from "./esperasPanel.mjs";

type Llamada = [string, ...unknown[]];

/** Página de mentira: anota las llamadas; la red «nunca» queda en reposo si `reposo` es false. */
function paginaFalsa(reposo: boolean) {
  const llamadas: Llamada[] = [];
  return {
    llamadas,
    goto: async (url: string, opciones?: { waitUntil?: string }) => {
      llamadas.push(["goto", url, opciones?.waitUntil]);
      if (opciones?.waitUntil === "networkidle") throw new Error("Timeout 30000ms exceeded");
      return "respuesta";
    },
    waitForLoadState: async (cual?: string, opciones?: { timeout?: number }) => {
      llamadas.push(["estado", cual, opciones?.timeout]);
      if (cual === "networkidle" && !reposo) throw new Error("Timeout exceeded");
    },
    waitForNavigation: async (opciones?: { waitUntil?: string }) => {
      llamadas.push(["navegacion", opciones?.waitUntil]);
      if (opciones?.waitUntil === "networkidle") throw new Error("Timeout 30000ms exceeded");
      return "respuesta";
    },
  };
}

describe("sinCortePorRed", () => {
  it("goto con «networkidle» espera a «load» y la red en reposo no puede vencer", async () => {
    const p = sinCortePorRed(paginaFalsa(false));
    const r = await p.goto("https://x.test/admin", { waitUntil: "networkidle" });
    assert.equal(r, "respuesta");
    assert.deepEqual(p.llamadas, [
      ["goto", "https://x.test/admin", "load"],
      ["estado", "networkidle", ESPERA_RED_MS],
    ]);
  });

  it("sin el cambio, la misma navegación vence (la prueba falla cuando debe)", async () => {
    const p = paginaFalsa(false);
    await assert.rejects(p.goto("https://x.test/admin", { waitUntil: "networkidle" }));
  });

  it("otras esperas de goto pasan tal cual", async () => {
    const p = sinCortePorRed(paginaFalsa(true));
    await p.goto("https://x.test/", { waitUntil: "domcontentloaded" });
    await p.goto("https://x.test/");
    assert.deepEqual(p.llamadas, [
      ["goto", "https://x.test/", "domcontentloaded"],
      ["goto", "https://x.test/", undefined],
    ]);
  });

  it("waitForLoadState y waitForNavigation con «networkidle» tampoco vencen", async () => {
    const p = sinCortePorRed(paginaFalsa(false));
    await p.waitForLoadState("networkidle");
    assert.equal(await p.waitForNavigation({ waitUntil: "networkidle" }), "respuesta");
    await p.waitForLoadState("load");
    assert.deepEqual(p.llamadas, [
      ["estado", "networkidle", ESPERA_RED_MS],
      ["navegacion", "load"],
      ["estado", "networkidle", ESPERA_RED_MS],
      ["estado", "load", undefined],
    ]);
  });

  it("todas las páginas de todos los contextos del navegador salen cambiadas", async () => {
    const pagina = paginaFalsa(false);
    const navegador = navegadorSinCortePorRed({
      newContext: async () => ({ newPage: async () => pagina }),
    });
    const p = await (await navegador.newContext()).newPage();
    await p.goto("https://x.test/admin", { waitUntil: "networkidle" });
    assert.equal(pagina.llamadas[0]?.[2], "load");
  });
});

describe("hallazgoDeCorte", () => {
  it("deja el motivo en una línea y sin query", () => {
    const h = hallazgoDeCorte(
      new Error("page.goto: Timeout en https://x.test/admin?clave=secreta\nCall log: …"),
    );
    assert.equal(h.pantalla, "pasada-cortada");
    assert.equal(h.ok, false);
    assert.equal(h.detalle, "page.goto: Timeout en https://x.test/admin");
  });
});

describe("revision-panel.mjs", () => {
  const fuente = fs.readFileSync(
    path.join(process.cwd(), "scripts", "qa", "revision-panel.mjs"),
    "utf8",
  );

  it("usa las esperas que no cortan y escribe los hallazgos aunque la pasada se corte", () => {
    assert.match(fuente, /navegadorSinCortePorRed\(/);
    assert.match(fuente, /hallazgoDeCorte\(/);
  });
});
