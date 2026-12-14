// Desde esta carpeta, ejecutar con Node.js 20 o posterior: node pruebas.cjs
const assert = require("node:assert/strict");
const { generar } = require("./motor.js");
let casos = 0;
for (const tipo of ["mazmorra", "cueva", "hibrido"])
  for (const ancho of [56, 80, 104])
    for (let densidad = 1; densidad <= 5; densidad++)
      for (let semilla = 0; semilla < 12; semilla++) {
        const o = { tipo, ancho, densidad, semilla: String(semilla) };
        const m = generar(o);
        const { mapa, w, h, entrada, salida, ruta, cofres } = m;
        assert.equal(ruta[0], entrada);
        assert.equal(ruta.at(-1), salida);
        assert.notEqual(entrada, salida);
        assert.equal(mapa[entrada], tipo === "cueva" ? 2 : 1);
        assert.equal(mapa[salida], tipo === "mazmorra" ? 1 : 2);
        for (let i = 1; i < ruta.length; i++) {
          const a = ruta[i - 1],
            b = ruta[i];
          assert.ok(mapa[b]);
          assert.equal(
            Math.abs((a % w) - (b % w)) +
              Math.abs(Math.floor(a / w) - Math.floor(b / w)),
            1,
          );
        }
        const dist = new Map([[entrada, 0]]);
        for (const [p, d] of dist)
          for (const q of [p - 1, p + 1, p - w, p + w]) {
            if (mapa[q] && !dist.has(q)) dist.set(q, d + 1);
          }
        assert.equal(dist.size, mapa.filter(Boolean).length);
        assert.equal(dist.get(salida), ruta.length - 1);
        assert.ok(cofres.every((p) => dist.has(p) && !ruta.includes(p)));
        assert.equal(mapa.length, w * h);
        if (semilla === 0) assert.deepEqual(m, generar(o));
        casos++;
      }
console.log(casos + " mapas verificados");
