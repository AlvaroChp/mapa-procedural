"use strict";
function azarDe(texto) {
  let n = 2166136261;
  for (const c of texto) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return function () {
    n = (n + 0x6d2b79f5) | 0;
    let x = Math.imul(n ^ (n >>> 15), 1 | n);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function generar({ tipo, semilla, ancho, densidad }) {
  const w = ancho,
    h = Math.round(w * 0.65),
    n = w * h;

  const azar = azarDe(semilla + "|" + tipo + "|" + w + "|" + densidad);
  const entero = (a, b) => a + Math.floor(azar() * (b - a + 1));
  const mapa = new Uint8Array(n),
    salas = [];
  const id = (x, y) => y * w + x;
  function pinta(x, y, v = 1) {
    if (x >= 2 && y >= 2 && x < w - 2 && y < h - 2) mapa[id(x, y)] = v;
  }
  function pasillo(a, b) {
    let [x, y] = a;
    const horizontal = () => {
      while (x !== b[0]) {
        x += Math.sign(b[0] - x);
        pinta(x, y);
      }
    };
    const vertical = () => {
      while (y !== b[1]) {
        y += Math.sign(b[1] - y);
        pinta(x, y);
      }
    };
    if (azar() < 0.5) {
      horizontal();
      vertical();
    } else {
      vertical();
      horizontal();
    }
  }
  // BSP: una sala por hoja y una unión entre las dos ramas hermanas.
  function dividir(x, y, l, a) {
    const minimo = 15 - densidad;
    const horizontal = l >= 2 * minimo,
      vertical = a >= 2 * (minimo - 1);
    if (horizontal || vertical) {
      const ejeX = horizontal && (!vertical || l / a > 0.85 + azar() * 0.5);
      const corte = ejeX
        ? entero(minimo, l - minimo)
        : entero(minimo - 1, a - minimo + 1);
      const uno = dividir(x, y, ejeX ? corte : l, ejeX ? a : corte);
      const dos = ejeX
        ? dividir(x + corte, y, l - corte, a)
        : dividir(x, y + corte, l, a - corte);
      pasillo(uno, dos);
      return azar() < 0.5 ? uno : dos;
    }
    const sx = entero(Math.max(4, Math.floor(l * 0.51)), l - 3);
    const sy = entero(Math.max(4, Math.floor(a * 0.51)), a - 3);
    const ox = x + entero(1, l - sx - 1),
      oy = y + entero(1, a - sy - 1);
    for (let i = ox; i < ox + sx; i++)
      for (let j = oy; j < oy + sy; j++) pinta(i, j);
    const centro = [ox + (sx >> 1), oy + (sy >> 1)];
    salas.push(centro);
    return centro;
  }
  if (tipo !== "mazmorra") throw Error("Terreno no disponible");
  {
    dividir(1, 1, w - 2, h - 2);
    for (const a of salas)
      if (azar() < 0.29) {
        const dist = (b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
        const otro = salas
          .filter((b) => dist(b) > 1)
          .sort((u, v) => dist(u) - dist(v))[1];
        if (otro) pasillo(a, otro);
      }
  }
  const pasos = [1, -1, w, -w];
  function buscar(inicio, visitados) {
    const cola = [inicio],
      padre = new Int32Array(n).fill(-1);
    padre[inicio] = inicio;
    for (let i = 0; i < cola.length; i++) {
      const p = cola[i];
      if (visitados) visitados[p] = 1;
      for (const d of pasos)
        if (mapa[p + d] && padre[p + d] === -1) {
          padre[p + d] = p;
          cola.push(p + d);
        }
    }
    return { cola, padre, fin: cola.at(-1) };
  }
  const inicio = buscar(mapa.findIndex(Boolean)).fin;
  const { padre, cola, fin } = buscar(inicio);
  const ruta = [fin];
  while (ruta.at(-1) !== inicio) ruta.push(padre[ruta.at(-1)]);
  if (fin % w > inicio % w) ruta.reverse();
  if (cola.length !== mapa.reduce((s, v) => s + !!v, 0))
    throw Error("Mapa desconectado");
  const entrada = ruta[0],
    salida = ruta.at(-1);
  const ocupados = [entrada, salida];
  const cofres = [],
    luces = [],
    camino = new Set(ruta);
  const lejos = (a, b, r) =>
    Math.hypot((a % w) - (b % w), Math.floor(a / w) - Math.floor(b / w)) >= r;
  const libres = cola.filter(
    (p) => mapa[p] && !camino.has(p) && ocupados.every((q) => lejos(p, q, 4)),
  );
  for (
    let i = 0;
    i < libres.length * 2 && cofres.length < Math.round(w / 14);
    i++
  ) {
    const p = libres[entero(0, libres.length - 1)];
    if (pasos.every((d) => mapa[p + d]) && cofres.every((q) => lejos(p, q, 9)))
      cofres.push(p);
  }
  for (const p of cola) {
    if (
      mapa[p] &&
      !mapa[p - w] &&
      mapa[p + 1] &&
      mapa[p - 1] &&
      azar() < 0.24 &&
      [...ocupados, ...cofres, ...luces].every((q) =>
        lejos(p, q, 6),
      )
    )
      luces.push(p);
  }
  return {
    w,
    h,
    mapa,
    salas,
    entrada,
    salida,
    ruta,
    cofres,
    luces,
    suelo: mapa.filter(Boolean).length,
  };
}
if (typeof module !== "undefined") module.exports = { generar };
