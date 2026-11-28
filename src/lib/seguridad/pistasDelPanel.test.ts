import assert from "node:assert/strict";
import { test } from "node:test";

import { withPayload } from "@payloadcms/next/withPayload";

import { pistasSoloEnElPanel, RUTAS_DEL_PANEL, type ReglaDeCabeceras } from "./pistasDelPanel";

const PISTA = "Sec-CH-Prefers-Color-Scheme";
const delTema = (r: ReglaDeCabeceras) =>
  r.headers.filter(
    (c) => /^(accept-ch|critical-ch|vary)$/i.test(c.key) && /prefers-color-scheme/i.test(c.value),
  );

test("las pistas del tema pasan de todas las rutas a /admin, y lo demás se queda", () => {
  const reglas: ReglaDeCabeceras[] = [
    { source: "/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    {
      source: "/:path*",
      headers: [
        { key: "Accept-CH", value: PISTA },
        { key: "Vary", value: PISTA },
        { key: "Critical-CH", value: PISTA },
        { key: "X-Powered-By", value: "Next.js, Payload" },
      ],
    },
  ];
  assert.deepEqual(pistasSoloEnElPanel(reglas), [
    { source: "/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    { source: "/:path*", headers: [{ key: "X-Powered-By", value: "Next.js, Payload" }] },
    {
      source: RUTAS_DEL_PANEL,
      headers: [
        { key: "Accept-CH", value: PISTA },
        { key: "Vary", value: PISTA },
        { key: "Critical-CH", value: PISTA },
      ],
    },
  ]);
});

test("una regla que solo traía las pistas no deja una regla vacía", () => {
  const r = pistasSoloEnElPanel([
    { source: "/:path*", headers: [{ key: "critical-ch", value: PISTA }] },
  ]);
  assert.deepEqual(r, [
    { source: RUTAS_DEL_PANEL, headers: [{ key: "critical-ch", value: PISTA }] },
  ]);
});

test("no toca un Vary ni un Accept-CH de otra cosa", () => {
  const reglas: ReglaDeCabeceras[] = [
    {
      source: "/:path*",
      headers: [
        { key: "Vary", value: "Accept-Encoding" },
        { key: "Accept-CH", value: "Sec-CH-UA-Mobile" },
      ],
    },
  ];
  assert.deepEqual(pistasSoloEnElPanel(reglas), reglas);
});

test("con el withPayload REAL: fuera de /admin no queda ninguna pista, y en /admin están las tres", async () => {
  const propias = [
    { source: "/:path*", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
  ];
  const config = withPayload({ headers: async () => propias });
  const crudas = (await config.headers?.()) as ReglaDeCabeceras[];
  // Si Payload deja de ponerlas (o cambia cómo), esta prueba avisa: revisar `pistasDelPanel.ts`.
  const antes = crudas.filter((r) => r.source !== RUTAS_DEL_PANEL).flatMap(delTema);
  assert.ok(
    antes.some((c) => c.key.toLowerCase() === "critical-ch"),
    "withPayload ya no pone Critical-CH en todas las rutas: revisar si esto sigue haciendo falta",
  );

  const reglas = pistasSoloEnElPanel(crudas);
  for (const r of reglas) {
    if (r.source !== RUTAS_DEL_PANEL) assert.deepEqual(delTema(r), [], r.source);
  }
  const panel = reglas.filter((r) => r.source === RUTAS_DEL_PANEL).flatMap((r) => r.headers);
  assert.deepEqual(panel.map((c) => c.key.toLowerCase()).sort(), [
    "accept-ch",
    "critical-ch",
    "vary",
  ]);
  // Las cabeceras propias siguen, y en su sitio.
  assert.deepEqual(reglas[0], propias[0]);
});
