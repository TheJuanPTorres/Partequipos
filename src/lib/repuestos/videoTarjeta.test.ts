import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  anchoPanel,
  avisosVideoTarjeta,
  flipDesde,
  masCentrada,
  posicionPanel,
  puedeReproducir,
  videoDeTarjeta,
  type Caja,
} from "./videoTarjeta";

describe("videoDeTarjeta", () => {
  it("solo con la relación poblada y una URL", () => {
    assert.equal(videoDeTarjeta(7), null);
    assert.equal(videoDeTarjeta(null), null);
    assert.equal(videoDeTarjeta({ id: 7, url: " " }), null);
    assert.deepEqual(videoDeTarjeta({ id: 7, url: "https://x/v.webm", mimeType: "video/webm" }), {
      url: "https://x/v.webm",
      tipo: "video/webm",
    });
    assert.equal(videoDeTarjeta({ url: "https://x/v.mp4", mimeType: null })?.tipo, "video/mp4");
  });
});

describe("avisosVideoTarjeta", () => {
  it("avisa si no es cuadrado o pesa más de 3 MB; cuadrado y ligero, nada", () => {
    assert.deepEqual(avisosVideoTarjeta({ ancho: 720, alto: 720, peso: 2_000_000 }), []);
    assert.deepEqual(avisosVideoTarjeta({ ancho: 720, alto: 718, peso: 1 }), []);
    assert.match(avisosVideoTarjeta({ ancho: 1280, alto: 720 })[0]!, /No es cuadrado/);
    assert.match(avisosVideoTarjeta({ peso: 3.5 * 1024 * 1024 })[0]!, /Pesa 3,5 MB/);
    assert.equal(avisosVideoTarjeta({ ancho: 1280, alto: 720, peso: 9e6 }).length, 2);
    // Sin medidas todavía (el vídeo no ha cargado sus metadatos), no se inventa un aviso.
    assert.deepEqual(avisosVideoTarjeta({}), []);
  });
});

describe("puedeReproducir", () => {
  const base = { reducirMovimiento: false, oculta: false };
  it("no con reducir movimiento, ahorro de datos, 2g/3g ni la pestaña oculta", () => {
    assert.equal(puedeReproducir(base), true);
    assert.equal(puedeReproducir({ ...base, tipoConexion: "4g" }), true);
    assert.equal(puedeReproducir({ ...base, reducirMovimiento: true }), false);
    assert.equal(puedeReproducir({ ...base, ahorroDatos: true }), false);
    assert.equal(puedeReproducir({ ...base, oculta: true }), false);
    for (const t of ["slow-2g", "2g", "3g"])
      assert.equal(puedeReproducir({ ...base, tipoConexion: t }), false);
  });
});

describe("anchoPanel", () => {
  it("clamp(360, 32vw, 480), con la escala desde 1600 y sin pasarse de la ventana", () => {
    const de = (ventana: number, alto = 2000) => anchoPanel({ ventana, alto, arriba: 80, pie: 64 });
    assert.equal(de(1440), 460);
    assert.equal(de(1024), 360);
    assert.equal(de(1920), 576);
    assert.equal(de(3840), 1152);
    assert.equal(de(360), 328);
    // Zoom al 200 % de 1440 (720 × 450 px CSS): cabe en el alto bajo la cabecera.
    assert.equal(anchoPanel({ ventana: 720, alto: 450, arriba: 70, pie: 64 }), 284);
  });
});

describe("posicionPanel", () => {
  const limites = { izquierda: 16, arriba: 86, derecha: 1424, abajo: 884 };
  const panel = { ancho: 460, alto: 560 };
  const cubre = (p: { izquierda: number; arriba: number }, t: Caja) =>
    p.izquierda <= t.izquierda &&
    p.arriba <= t.arriba &&
    p.izquierda + panel.ancho >= t.izquierda + t.ancho &&
    p.arriba + panel.alto >= t.arriba + t.alto;

  it("centrado sobre la tarjeta cuando cabe", () => {
    const t = { izquierda: 600, arriba: 300, ancho: 240, alto: 290 };
    const p = posicionPanel({ tarjeta: t, ...panel, limites });
    assert.equal(p.izquierda, 600 + 120 - 230);
    assert.equal(p.arriba, 300 + 145 - 280);
  });

  it("primera y última columna, última fila y bajo la cabecera: desplazado, mismo tamaño, dentro", () => {
    for (const t of [
      { izquierda: 20, arriba: 300, ancho: 240, alto: 290 },
      { izquierda: 1180, arriba: 300, ancho: 240, alto: 290 },
      { izquierda: 600, arriba: 590, ancho: 240, alto: 290 },
      { izquierda: 600, arriba: 90, ancho: 240, alto: 290 },
    ]) {
      const p = posicionPanel({ tarjeta: t, ...panel, limites });
      assert.ok(
        p.izquierda >= limites.izquierda && p.izquierda + panel.ancho <= limites.derecha,
        JSON.stringify(t),
      );
      assert.ok(
        p.arriba >= limites.arriba && p.arriba + panel.alto <= limites.abajo,
        JSON.stringify(t),
      );
      assert.ok(cubre(p, t), JSON.stringify(t));
    }
  });

  it("una tarjeta que asoma a medias: manda cubrir la huella", () => {
    const t = { izquierda: 600, arriba: 800, ancho: 240, alto: 290 };
    const p = posicionPanel({ tarjeta: t, ...panel, limites });
    assert.ok(cubre(p, t));
  });

  it("flipDesde lleva la caja del panel a la de la tarjeta", () => {
    assert.equal(
      flipDesde(
        { izquierda: 100, arriba: 50, ancho: 400, alto: 500 },
        { izquierda: 180, arriba: 150, ancho: 200, alto: 250 },
      ),
      "translate(80.00px, 100.00px) scale(0.5000, 0.5000)",
    );
  });
});

describe("masCentrada", () => {
  it("la más cerca del centro de las que se ven al menos a medias", () => {
    const t = [
      { arriba: 0, alto: 200, visible: 1 },
      { arriba: 320, alto: 200, visible: 1 },
      { arriba: 380, alto: 200, visible: 0.3 },
    ];
    assert.equal(masCentrada(t, 844), 1);
    assert.equal(masCentrada([{ arriba: 0, alto: 10, visible: 0.2 }], 844), -1);
  });
});
