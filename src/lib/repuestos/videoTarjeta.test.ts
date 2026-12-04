import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  anchoVideo,
  avisosVideoTarjeta,
  escalaPanel,
  colocarPanel,
  esquivarCaja,
  marcoVideo,
  flipDesde,
  masCentrada,
  porQueNoReproduce,
  precargaPermitida,
  siguientePrecarga,
  videoListo,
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
  it("no con reducir movimiento, ahorro de datos, 2g ni la pestaña oculta; con 3g, sí", () => {
    assert.equal(puedeReproducir(base), true);
    assert.equal(puedeReproducir({ ...base, tipoConexion: "4g" }), true);
    assert.equal(puedeReproducir({ ...base, reducirMovimiento: true }), false);
    assert.equal(puedeReproducir({ ...base, ahorroDatos: true }), false);
    assert.equal(puedeReproducir({ ...base, oculta: true }), false);
    for (const t of ["slow-2g", "2g"])
      assert.equal(puedeReproducir({ ...base, tipoConexion: t }), false);
    // «3g» es una estimación que oscila (Chrome la da en conexiones normales): hay efecto.
    assert.equal(puedeReproducir({ ...base, tipoConexion: "3g" }), true);
  });

  it("precarga: con 4g o sin dato, sí; con 3g, no (se pide con la intención); sin efecto, no", () => {
    assert.equal(precargaPermitida(base), true);
    assert.equal(precargaPermitida({ ...base, tipoConexion: "4g" }), true);
    assert.equal(precargaPermitida({ ...base, tipoConexion: "3g" }), false);
    assert.equal(precargaPermitida({ ...base, tipoConexion: "2g" }), false);
    assert.equal(precargaPermitida({ ...base, ahorroDatos: true }), false);
    assert.equal(precargaPermitida({ ...base, reducirMovimiento: true }), false);
  });
});

describe("anchoVideo", () => {
  it("clamp(308, 26,4vw, 396) —un 10 % más que la v3—, escalado desde 1600 y dentro de la ventana", () => {
    assert.equal(anchoVideo(1440), 380);
    assert.equal(anchoVideo(1024), 308);
    assert.equal(anchoVideo(1920), 475);
    assert.equal(anchoVideo(3840), 950);
    assert.equal(anchoVideo(300), 268);
  });
});

describe("escalaPanel", () => {
  // Una baldosa del índice a 1440: 200 × 260, con el hueco de la foto de 172 de ancho.
  const tarjeta = { ancho: 200, alto: 260 };
  it("el hueco de la foto pasa a medir el ancho del vídeo: el mismo en todas las tarjetas", () => {
    const s = escalaPanel({ tarjeta, medio: 172, ventana: 1440, alto: 900, arriba: 80 });
    assert.equal(Math.round(172 * s), 380);
    // Otra tarjeta con otro hueco: el vídeo mide lo mismo.
    const s2 = escalaPanel({
      tarjeta: { ancho: 250, alto: 300 },
      medio: 222,
      ventana: 1440,
      alto: 900,
      arriba: 80,
    });
    assert.equal(Math.round(222 * s2), 380);
  });
  it("si no cabe en alto (zoom al 200 %), se queda en lo que cabe, y nunca encoge", () => {
    const s = escalaPanel({ tarjeta, medio: 172, ventana: 720, alto: 450, arriba: 70 });
    assert.ok(260 * s <= 450 - 70 - 32 + 1e-9);
    assert.equal(
      escalaPanel({
        tarjeta: { ancho: 600, alto: 700 },
        medio: 560,
        ventana: 1440,
        alto: 900,
        arriba: 80,
      }),
      1,
    );
    assert.equal(escalaPanel({ tarjeta, medio: 0, ventana: 1440, alto: 900, arriba: 80 }), 1);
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
      "translate(80.00px, 100.00px) scale(0.5000)",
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

describe("porQueNoReproduce", () => {
  it("da el motivo, o null si se reproduce", () => {
    const base = { reducirMovimiento: false, oculta: false };
    assert.equal(porQueNoReproduce({ ...base, tipoConexion: "4g" }), null);
    assert.equal(porQueNoReproduce({ ...base, tipoConexion: "3g" }), null);
    assert.equal(
      porQueNoReproduce({ ...base, tipoConexion: "2g" }),
      "conexión 2g según el navegador",
    );
    assert.equal(porQueNoReproduce({ ...base, ahorroDatos: true }), "ahorro de datos");
  });
});

describe("videoListo", () => {
  it("desde HAVE_FUTURE_DATA (3)", () => {
    assert.deepEqual([0, 1, 2, 3, 4].map(videoListo), [false, false, false, true, true]);
  });
});

describe("siguientePrecarga", () => {
  it("primero las que se ven, en su orden; después la más cercana a la pantalla", () => {
    const alto = 800;
    assert.equal(siguientePrecarga([], alto), -1);
    // Debajo lejos, visible, visible: la primera visible.
    assert.equal(
      siguientePrecarga(
        [
          { arriba: 2000, alto: 300 },
          { arriba: 100, alto: 300 },
          { arriba: 500, alto: 300 },
        ],
        alto,
      ),
      1,
    );
    // Ninguna visible: la de arriba a 200 px gana a la de abajo a 400.
    assert.equal(
      siguientePrecarga(
        [
          { arriba: 1200, alto: 300 },
          { arriba: -500, alto: 300 },
        ],
        alto,
      ),
      1,
    );
  });
});

describe("marcoVideo", () => {
  it("la caja del vídeo con contain: centrada y con sus proporciones (cuadrada si no se saben)", () => {
    assert.deepEqual(marcoVideo({ ancho: 400, alto: 300 }, { ancho: 720, alto: 720 }), {
      izquierda: 50,
      arriba: 0,
      ancho: 300,
      alto: 300,
    });
    assert.deepEqual(marcoVideo({ ancho: 300, alto: 400 }, { ancho: 0, alto: 0 }), {
      izquierda: 0,
      arriba: 50,
      ancho: 300,
      alto: 300,
    });
    const ancho = marcoVideo({ ancho: 400, alto: 300 }, { ancho: 1600, alto: 900 });
    assert.equal(ancho.ancho, 400);
    assert.equal(ancho.alto, 225);
    assert.equal(ancho.arriba, 37.5);
  });
});

describe("colocarPanel", () => {
  // 1440 al 200 %: ventana efectiva de 720 × 450.
  const limites = { izquierda: 16, arriba: 70, derecha: 704, abajo: 434 };
  const whatsapp = { izquierda: 648, arriba: 378, ancho: 56, alto: 56 };
  const pisa = (r: { izquierda: number; arriba: number; escala: number }, t: Caja) =>
    r.izquierda < 648 + 56 + 8 &&
    r.izquierda + t.ancho * r.escala > 648 - 8 &&
    r.arriba < 378 + 56 + 8 &&
    r.arriba + t.alto * r.escala > 378 - 8;
  it("sin pisar el WhatsApp, a su escala", () => {
    const tarjeta = { izquierda: 100, arriba: 120, ancho: 160, alto: 200 };
    const r = colocarPanel({ tarjeta, escala: 1.4, limites, caja: whatsapp, aire: 8 });
    assert.equal(r.escala, 1.4);
    assert.equal(r.debajo, false);
  });
  it("si apartarse destaparía la tarjeta, crece menos hasta no pisarlo (sin destaparla)", () => {
    // Tarjeta ancha en una ventana baja: a 1,1 ni cabe a la izquierda del botón ni encima.
    const tarjeta = { izquierda: 30, arriba: 80, ancho: 600, alto: 290 };
    const r = colocarPanel({ tarjeta, escala: 1.1, limites, caja: whatsapp, aire: 8 });
    assert.equal(r.debajo, false);
    assert.ok(r.escala < 1.1 && r.escala >= 1, String(r.escala));
    assert.ok(!pisa(r, tarjeta));
    assert.ok(r.izquierda >= 15.5 && r.arriba >= 69.5);
    assert.ok(r.izquierda <= 30.5 && r.izquierda + 600 * r.escala >= 629.5);
    assert.ok(r.arriba <= 80.5 && r.arriba + 290 * r.escala >= 369.5);
  });
  it("si la propia tarjeta está bajo el WhatsApp, va por debajo de él", () => {
    const tarjeta = { izquierda: 540, arriba: 250, ancho: 160, alto: 180 };
    const r = colocarPanel({ tarjeta, escala: 1.4, limites, caja: whatsapp, aire: 8 });
    assert.equal(r.debajo, true);
  });
  it("sin WhatsApp, nada cambia", () => {
    const tarjeta = { izquierda: 540, arriba: 250, ancho: 160, alto: 180 };
    const r = colocarPanel({ tarjeta, escala: 1.4, limites, caja: null, aire: 8 });
    assert.equal(r.escala, 1.4);
    assert.equal(r.debajo, false);
  });
});

describe("esquivarCaja", () => {
  const limites = { izquierda: 16, arriba: 96, derecha: 1424, abajo: 884 };
  const whatsapp = { izquierda: 1360, arriba: 820, ancho: 56, alto: 56 };
  const base = { ancho: 300, alto: 360, limites, caja: whatsapp, aire: 8 };
  it("si no lo pisa, no se mueve", () => {
    const pos = { izquierda: 200, arriba: 300 };
    const tarjeta = { izquierda: 250, arriba: 350, ancho: 200, alto: 260 };
    assert.deepEqual(esquivarCaja({ ...base, pos, tarjeta }), pos);
  });
  it("si lo pisa, se aparta lo justo (a la izquierda o arriba) sin destapar la tarjeta", () => {
    const tarjeta = { izquierda: 1100, arriba: 600, ancho: 200, alto: 260 };
    const pos = { izquierda: 1080, arriba: 520 };
    const r = esquivarCaja({ ...base, pos, tarjeta });
    assert.ok(r.izquierda + 300 <= 1360 - 8 || r.arriba + 360 <= 820 - 8);
    assert.ok(r.izquierda <= 1100 && r.izquierda + 300 >= 1300);
    assert.ok(r.arriba <= 600 && r.arriba + 360 >= 860);
  });
  it("si apartarse destaparía la tarjeta, se queda (el panel va por encima)", () => {
    const tarjeta = { izquierda: 1180, arriba: 640, ancho: 230, alto: 240 };
    const pos = { izquierda: 1120, arriba: 520 };
    assert.deepEqual(esquivarCaja({ ...base, pos, tarjeta }), pos);
  });
});
