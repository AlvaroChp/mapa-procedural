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

// Verificación independiente: cada cierre aísla la salida incluso si los
// demás están abiertos. Cada llave está en el tramo anterior a su puerta.
let comprobados = 0;
for (const tipo of ["mazmorra", "cueva", "hibrido"])
  for (const ancho of [56, 80, 104])
    for (let densidad = 1; densidad <= 5; densidad++)
      for (let cierres = 1; cierres <= 5; cierres++) {
        const o = {
          tipo,
          ancho,
          densidad,
          cierres,
          semilla: String(cierres * densidad + ancho),
        };
        const m = generar(o),
          {
            entrada,
            salida,
            mapa,
            w,
            ruta,
            puertas,
            cofres,
            normales,
            tesoro,
          } = m;
        const alrededor = [1, -1, w, -w];
        const medir = (origen, bloqueos) => {
          const dist = new Map([[origen, 0]]);
          for (const [p, d] of dist)
            for (const paso of alrededor) {
              const q = p + paso;
              if (mapa[q] && !dist.has(q) && !bloqueos.has(q))
                dist.set(q, d + 1);
            }
          return dist;
        };
        assert.equal(puertas.length, cierres);
        const ubicaciones = [
          entrada,
          salida,
          ...cofres,
          ...normales,
          ...puertas.flatMap((g) => [g.p, g.llave]),
        ];
        if (tesoro) ubicaciones.push(tesoro.llave);
        assert.equal(new Set(ubicaciones).size, ubicaciones.length);
        assert.ok(ubicaciones.every((p) => mapa[p]));
        const total = medir(entrada, new Set());
        assert.equal(total.size, m.suelo);
        let actual = entrada,
          longitud = 0;
        for (const [i, g] of puertas.entries()) {
          const zona = medir(entrada, new Set([g.p]));
          assert.ok(!zona.has(salida) && zona.has(g.llave));
          assert.ok(
            puertas.slice(i + 1).every((otra) => !zona.has(otra.llave)),
          );
          assert.ok(
            ruta.includes(g.llave) && ruta.indexOf(g.llave) < ruta.indexOf(g.p),
          );
          const tramo = medir(
            actual,
            new Set(puertas.slice(i).map((x) => x.p)),
          );
          longitud += tramo.get(g.llave);
          actual = g.llave;
        }
        longitud += medir(actual, new Set()).get(salida);
        assert.equal(ruta.length - 1, longitud);
        assert.ok(
          ruta.every(
            (p, i) => mapa[p] && (!i || alrededor.includes(p - ruta[i - 1])),
          ),
        );
        assert.equal(puertas.at(-1).jefe, true);
        comprobados++;
      }
console.log(comprobados + " mapas con cierres verificados");
