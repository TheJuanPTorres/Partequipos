import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  ampliacion,
  avisosVideoTarjeta,
  cajaEscalada,
  escalaPara,
  masCentrada,
  posicionEn,
  puedeReproducir,
  videoDeTarjeta,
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

describe("ampliación", () => {
  const limites = { izquierda: 8, arriba: 88, derecha: 1432, abajo: 892 };
  const caja = { izquierda: 600, arriba: 400, ancho: 200, alto: 200 };

  it("aumento 1,5 desde 1440 y 1,3 por debajo", () => {
    assert.equal(escalaPara(1440), 1.5);
    assert.equal(escalaPara(3840), 1.5);
    assert.equal(escalaPara(1439), 1.3);
    assert.equal(escalaPara(1024), 1.3);
  });

  it("la primera columna crece a la derecha, la última a la izquierda, el centro desde el centro", () => {
    const de = (columna: "primera" | "centro" | "ultima") =>
      ampliacion({ caja, escala: 1.5, columna, fila: "centro", limites })!.origen.x;
    assert.equal(de("primera"), 0);
    assert.equal(de("ultima"), 1);
    assert.equal(de("centro"), 0.5);
  });

  it("nunca bajo la cabecera ni fuera de la pantalla: cambia de origen o encoge", () => {
    // Pegada a la cabecera: desde el centro asomaría por arriba, así que crece hacia abajo.
    const arriba = ampliacion({
      caja: { ...caja, arriba: 90 },
      escala: 1.5,
      columna: "centro",
      fila: "centro",
      limites,
    })!;
    assert.equal(arriba.origen.y, 0);
    const c = cajaEscalada({ ...caja, arriba: 90 }, arriba.escala, arriba.origen);
    assert.ok(c.arriba >= limites.arriba);
    // Casi tan alta como la pantalla: encoge el aumento hasta que cabe.
    const alta = ampliacion({
      caja: { izquierda: 600, arriba: 100, ancho: 300, alto: 700 },
      escala: 1.5,
      columna: "centro",
      fila: "centro",
      limites,
    })!;
    assert.ok(alta.escala < 1.5 && alta.escala >= 1.1);
    // Sin sitio ni a 1,1: no se amplía.
    assert.equal(
      ampliacion({
        caja: { izquierda: 8, arriba: 88, ancho: 1424, alto: 804 },
        escala: 1.5,
        columna: "centro",
        fila: "centro",
        limites,
      }),
      null,
    );
  });

  it("no pisa el botón flotante de WhatsApp", () => {
    const evitar = { izquierda: 1360, arriba: 820, ancho: 56, alto: 56 };
    const r = ampliacion({
      caja: { izquierda: 1150, arriba: 600, ancho: 200, alto: 200 },
      escala: 1.3,
      columna: "centro",
      fila: "centro",
      limites,
      evitar,
    })!;
    const c = cajaEscalada(
      { izquierda: 1150, arriba: 600, ancho: 200, alto: 200 },
      r.escala,
      r.origen,
    );
    // Desde el centro asomaría sobre el botón; crece hacia otro lado.
    assert.notDeepEqual(r.origen, { x: 0.5, y: 0.5 });
    assert.ok(c.izquierda + c.ancho <= evitar.izquierda || c.arriba + c.alto <= evitar.arriba);
  });

  it("posición en la rejilla", () => {
    const lefts = [0, 250, 500, 750, 1000];
    assert.equal(posicionEn(0, lefts), "primera");
    assert.equal(posicionEn(1000, lefts), "ultima");
    assert.equal(posicionEn(500, lefts), "centro");
    assert.equal(posicionEn(10, [10, 10]), "centro");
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
